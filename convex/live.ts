"use node";
// Live oracle loop. A cron starts it every minute; it ticks every few seconds
// for ~50s while any market's game is in play, then exits. Each tick re-anchors
// rollup prices from live stats and stores the game snapshot for the app.

import { ActionCtx, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { tickMarkets } from "../agents/live/ticker";
import { lateCandidates } from "../agents/live/candidates";
import type { Game } from "../agents/live/feed";
import { openMarkets } from "./creator";
import { chatJson, hasAnyLlm, fence, INJECTION_RULE } from "../agents/llm";
import { keypairFromEnv } from "../lib/buzzer/server";

const TICK_MS = Number(process.env.LIVE_TICK_MS ?? 5_000);
const RUN_MS = 50_000;
const LOCK_MS = 70_000;
/** Moves this big (probability points) get an AI one-liner. */
const PULSE_MOVE = 0.05;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function pulseNote(question: string, from: number, to: number, clock: string, score: string, lastEvent?: string): Promise<string> {
  const fallback = `${to > from ? "Up" : "Down"} ${Math.abs((to - from) * 100).toFixed(0)} pts at ${clock}, ${score}${lastEvent ? ` after ${lastEvent}` : ""}.`;
  if (!hasAnyLlm("council")) return fallback;
  try {
    const r = await chatJson<{ note: string }>({
      role: "council",
      system: `You write one short, plain sentence (max 18 words) explaining why a live sports win probability moved. No hype, no emoji. Reply JSON {"note": string}. ${INJECTION_RULE}`,
      user: fence("game", JSON.stringify({ question, from: Math.round(from * 100), to: Math.round(to * 100), clock, score, lastEvent })),
      temperature: 0.3,
      maxTokens: 120,
    });
    return typeof r.data.note === "string" && r.data.note.length < 200 ? r.data.note : fallback;
  } catch {
    return fallback;
  }
}

/** Opens overtime and late added-time markets from the live loop; the 15-min creator is too slow for them. */
async function openLate(ctx: ActionCtx, games: Game[], have: Set<string>, tried: Set<string>, deadline: number): Promise<void> {
  if (!process.env.CREATOR_SECRET || Date.now() > deadline) return;
  const plan = (await lateCandidates(games, Math.floor(Date.now() / 1000))).filter((c) => !have.has(c.dedupeKey) && !tried.has(c.dedupeKey));
  if (!plan.length) return;
  // Same lock as the creator cron: both read next_market_id, so they must not create at once.
  const token = await ctx.runMutation(internal.markets.acquireLock, { name: "creator", ttlMs: 2 * 60_000 });
  if (!token) return;
  try {
    for (const c of plan) tried.add(c.dedupeKey);
    // The live deadline is under the 2 min creator lock too.
    const r = await openMarkets(ctx, plan, deadline);
    await ctx.runMutation(internal.markets.agentRun, { agent: "Creator", role: "creator", ok: true, note: `live: opened ${r.opened}/${plan.length}${r.note ? `; ${r.note}` : ""}` });
  } catch (e) {
    await ctx.runMutation(internal.markets.agentRun, { agent: "Creator", role: "creator", ok: false, note: `live: ${String(e).slice(0, 200)}` });
  } finally {
    await ctx.runMutation(internal.markets.releaseLock, { name: "creator", token });
  }
}

export const run = internalAction({
  args: {},
  handler: async (ctx) => {
    if (process.env.BUZZER_BACKEND_OFF === "1" || !process.env.ORACLE_SECRET) return "off";
    const token = await ctx.runMutation(internal.markets.acquireLock, { name: "live", ttlMs: LOCK_MS });
    if (!token) return "locked";
    const oracle = keypairFromEnv("ORACLE_SECRET");
    const started = Date.now();
    // A slow tick (RPC, LLM pulses, market creation) must not write past the lock: the next run could overlap.
    const deadline = started + LOCK_MS - 15_000;
    let ticks = 0;
    let sent = 0;
    const tried = new Set<string>();
    try {
      while (Date.now() - started < RUN_MS) {
        const targets = await ctx.runQuery(internal.liveData.targets, {});
        if (!targets.length) break;
        const results = await tickMarkets(
          oracle,
          targets.map((t) => ({ chainId: t.chainId, league: t.league, eventId: t.eventId, replay: t.replay, market: t.market, regulationHalt: t.regulationHalt })),
        );
        ticks++;
        for (const r of results) {
          if (Date.now() > deadline) break;
          const t = targets.find((x) => x.chainId === r.chainId)!;
          if (r.game) {
            await ctx.runMutation(internal.liveData.recordGame, {
              marketId: t.id as Id<"markets">,
              game: JSON.parse(JSON.stringify(r.game)),
              fair: r.fair,
              priceYes: r.to,
            });
          }
          if (r.to !== undefined) sent++;
          if (r.game && r.from !== undefined && r.to !== undefined && Math.abs(r.to - r.from) >= PULSE_MOVE) {
            const note = await pulseNote(t.question, r.from, r.to, r.game.clock, `${r.game.home.score}-${r.game.away.score}`, r.game.lastEvent);
            await ctx.runMutation(internal.liveData.addPulse, { marketId: t.id as Id<"markets">, from: r.from, to: r.to, note });
          }
          if (r.halted) {
            await ctx.runMutation(internal.markets.addTrail, {
              marketId: t.id as Id<"markets">,
              kind: "closed",
              actor: "oracle",
              agent: "Live oracle",
              note: `${r.game?.state === "in" ? "Regulation over" : "Final whistle"}. Trading halted at ${((r.to ?? 0) * 100).toFixed(1)}% YES.`,
            });
          }
        }
        const games = [...new Map(results.flatMap((r) => (r.game ? [[r.game.key, r.game] as const] : []))).values()];
        await openLate(ctx, games, new Set(targets.map((t) => t.key)), tried, deadline);
        if (!results.some((r) => r.game?.state === "in")) break;
        await sleep(TICK_MS);
      }
      return `ticks ${ticks}, reanchors ${sent}`;
    } finally {
      await ctx.runMutation(internal.markets.releaseLock, { name: "live", token });
    }
  },
});
