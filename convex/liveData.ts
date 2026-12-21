// Queries and mutations for live game snapshots and AI pulses (V8 runtime).

import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";

const nowSec = () => Math.floor(Date.now() / 1000);

/** Open, delegated ESPN markets whose game may be live. */
export const targets = internalQuery({
  args: {},
  handler: async (ctx) => {
    const open = await ctx.db.query("markets").withIndex("by_status", (q) => q.eq("status", "open")).collect();
    const now = nowSec();
    return open
      .filter((m) => m.delegated && m.chainId !== undefined && m.resolution?.kind === "espn" && m.closeTime > now)
      .map((m) => ({
        id: m._id,
        key: m.key,
        chainId: m.chainId as number,
        league: m.resolution.league as string,
        eventId: m.resolution.eventId as string,
        replay: m.resolution.replay as { start: number; duration: number } | undefined,
        market: m.resolution.market as "added-time" | "overtime" | undefined,
        // Only markets whose committed rules say so stop at regulation; older ones run to the final whistle.
        regulationHalt: m.rules.some((r) => r.includes("regulation ends")),
        question: m.question,
      }));
  },
});

export const recordGame = internalMutation({
  args: { marketId: v.id("markets"), game: v.any(), fair: v.optional(v.number()), priceYes: v.optional(v.number()) },
  handler: async (ctx, { marketId, game, fair, priceYes }) => {
    const row = {
      key: game.key,
      marketId,
      league: game.league.league,
      leagueName: game.league.name,
      sport: game.league.sport,
      state: game.state,
      clock: game.clock,
      start: game.start,
      home: game.home,
      away: game.away,
      fair,
      lastEvent: game.lastEvent,
      updatedAt: Date.now(),
    };
    const existing = await ctx.db.query("games").withIndex("by_market", (q) => q.eq("marketId", marketId)).first();
    if (existing) await ctx.db.patch(existing._id, row);
    else await ctx.db.insert("games", row);
    if (priceYes !== undefined) {
      await ctx.db.patch(marketId, { priceYes, updatedAt: Date.now() });
      const m = await ctx.db.get(marketId);
      await ctx.db.insert("ticks", { marketId, t: nowSec(), p: priceYes, v: m?.volume ?? 0 });
    }
  },
});

export const openReplays = internalQuery({
  args: {},
  handler: async (ctx) => {
    const open = await ctx.db.query("markets").withIndex("by_status", (q) => q.eq("status", "open")).collect();
    return open.filter((m) => m.resolution?.replay).length;
  },
});

export const addPulse = internalMutation({
  args: { marketId: v.id("markets"), from: v.number(), to: v.number(), note: v.string() },
  handler: async (ctx, a) => {
    await ctx.db.insert("pulses", { ...a, t: nowSec() });
  },
});

export const game = query({
  args: { marketId: v.id("markets") },
  handler: (ctx, { marketId }) => ctx.db.query("games").withIndex("by_market", (q) => q.eq("marketId", marketId)).first(),
});

export const pulses = query({
  args: { marketId: v.id("markets") },
  handler: (ctx, { marketId }) =>
    ctx.db
      .query("pulses")
      .withIndex("by_market_t", (q) => q.eq("marketId", marketId))
      .order("desc")
      .take(20),
});

/** Every game with a market, for the board and the score strip. */
export const board = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("games").collect();
    return rows.sort((a, b) => (a.state === "in" ? 0 : 1) - (b.state === "in" ? 0 : 1) || a.start - b.start);
  },
});
