"use node";
// Live oracle loop. A cron starts it every minute; it ticks every few seconds
// for ~50s while any market's game is in play, then exits. Each tick re-anchors
// rollup prices from live stats and stores the game snapshot for the app.

import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { tickMarkets } from "../agents/live/ticker";
import { chatJson, hasAnyLlm, fence, INJECTION_RULE } from "../agents/llm";
import { keypairFromEnv } from "../lib/buzzer/server";

const TICK_MS = Number(process.env.LIVE_TICK_MS ?? 5_000);
const RUN_MS = 50_000;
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

export const run = internalAction({
  args: {},
  handler: async (ctx) => {
    if (process.env.BUZZER_BACKEND_OFF === "1" || !process.env.ORACLE_SECRET) return "off";
    const token = await ctx.runMutation(internal.markets.acquireLock, { name: "live", ttlMs: 70_000 });
    if (!token) return "locked";
    const oracle = keypairFromEnv("ORACLE_SECRET");
    const started = Date.now();
    let ticks = 0;
    let sent = 0;
    try {
      while (Date.now() - started < RUN_MS) {
        const targets = await ctx.runQuery(internal.liveData.targets, {});
        if (!targets.length) break;
        const results = await tickMarkets(
          oracle,
          targets.map((t) => ({ chainId: t.chainId, league: t.league, eventId: t.eventId, replay: t.replay })),
        );
        ticks++;
        for (const r of results) {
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
              note: `Final whistle. Trading halted at ${((r.to ?? 0) * 100).toFixed(1)}% YES.`,
            });
          }
        }
        if (!results.some((r) => r.game?.state === "in")) break;
        await sleep(TICK_MS);
      }
      return `ticks ${ticks}, reanchors ${sent}`;
    } finally {
      await ctx.runMutation(internal.markets.releaseLock, { name: "live", token });
    }
  },
});
