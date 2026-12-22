// Kickoff alerts: follow/unfollow from the browser, and the per-minute claim of who to notify.

import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { MAX_FOLLOWS, MAX_SUBS, STALE_GAME_MS, kickoffPayload, kickoffTargets, subscriptionError } from "../lib/push";

const subscription = v.object({
  endpoint: v.string(),
  keys: v.object({ p256dh: v.string(), auth: v.string() }),
  expirationTime: v.optional(v.union(v.number(), v.null())),
});

/** Fixed one-minute windows in the shared rateLimits table (apiAgents.cleanup expires them). */
async function limit(ctx: MutationCtx, key: string, max: number) {
  const now = Date.now();
  const windowStart = now - (now % 60_000);
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).first();
  if (row?.windowStart === windowStart && row.count >= max) throw new ConvexError("Too many requests");
  if (!row) await ctx.db.insert("rateLimits", { key, windowStart, count: 1 });
  else await ctx.db.patch(row._id, row.windowStart === windowStart ? { count: row.count + 1 } : { windowStart, count: 1 });
}

async function guard(ctx: MutationCtx, sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const err = subscriptionError(sub);
  if (err) throw new ConvexError(err);
  await limit(ctx, "push:all", 600);
  await limit(ctx, `push:${sub.endpoint}`, 20);
  return ctx.db.query("pushSubs").withIndex("by_endpoint", (q) => q.eq("endpoint", sub.endpoint)).first();
}

export const follow = mutation({
  args: { subscription, marketId: v.id("markets") },
  handler: async (ctx, { subscription: sub, marketId }) => {
    const row = await guard(ctx, sub);
    if (!(await ctx.db.get(marketId))) throw new ConvexError("Unknown market");
    const keys = { p256dh: sub.keys.p256dh, auth: sub.keys.auth };
    if (!row) {
      // Random endpoints on a real push host each make a row: bound new rows per minute and in total.
      await limit(ctx, "push:new", 30);
      if ((await ctx.db.query("pushSubs").take(MAX_SUBS)).length >= MAX_SUBS) throw new ConvexError("Alerts are full right now");
      await ctx.db.insert("pushSubs", { endpoint: sub.endpoint, ...keys, marketIds: [marketId], createdAt: Date.now() });
      return;
    }
    if (row.marketIds.includes(marketId)) return ctx.db.patch(row._id, keys);
    if (row.marketIds.length >= MAX_FOLLOWS) throw new ConvexError(`Max ${MAX_FOLLOWS} games`);
    await ctx.db.patch(row._id, { ...keys, marketIds: [...row.marketIds, marketId] });
  },
});

export const unfollow = mutation({
  args: { subscription, marketId: v.id("markets") },
  handler: async (ctx, { subscription: sub, marketId }) => {
    const row = await guard(ctx, sub);
    if (!row) return;
    const marketIds = row.marketIds.filter((m) => m !== marketId);
    if (marketIds.length) await ctx.db.patch(row._id, { marketIds });
    else await ctx.db.delete(row._id);
  },
});

/**
 * Cron, every minute. Cheap V8 work: claims (sub, market) pairs whose game just went live,
 * marks them notified in the same transaction (at most once), then hands the sends to Node.
 */
export const kickoffs = internalMutation({
  args: {},
  handler: async (ctx) => {
    if (process.env.BUZZER_BACKEND_OFF === "1" || !process.env.VAPID_PRIVATE_KEY) return 0;
    const fresh = Date.now() - STALE_GAME_MS;
    const games = (await ctx.db.query("games").withIndex("by_state_updated", (q) => q.eq("state", "in").gt("updatedAt", fresh)).take(200)).filter((g) => !g.key.startsWith("replay:"));
    if (!games.length) return 0;
    const payloads = new Map<Id<"markets">, ReturnType<typeof kickoffPayload>>();
    for (const g of games) {
      const m = await ctx.db.get(g.marketId);
      if (m && !m.resolution?.replay) payloads.set(g.marketId, kickoffPayload({ id: g.marketId, away: g.away?.abbr ?? "Away", home: g.home?.abbr ?? "Home", priceYes: m.priceYes }));
    }
    if (!payloads.size) return 0;
    const subs = await ctx.db.query("pushSubs").take(MAX_SUBS);
    const targets = kickoffTargets(
      subs.map((s) => ({ id: s._id, marketIds: s.marketIds, notified: s.notified })),
      new Set(payloads.keys()),
    );
    const sends = [];
    for (const s of subs) {
      const mine = targets.filter((t) => t.subId === s._id).map((t) => t.marketId);
      if (!mine.length) continue;
      const marketIds = s.marketIds.filter((m) => !mine.includes(m));
      // A sub with nothing left to alert would only hold a slot under MAX_SUBS.
      if (marketIds.length) await ctx.db.patch(s._id, { marketIds, notified: [...(s.notified ?? []), ...mine].slice(-MAX_FOLLOWS) });
      else await ctx.db.delete(s._id);
      for (const m of mine) sends.push({ endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth, payload: payloads.get(m)! });
    }
    if (sends.length) await ctx.scheduler.runAfter(0, internal.pushSend.sendKickoffs, { sends });
    return sends.length;
  },
});

export const byEndpoint = internalQuery({
  args: { endpoint: v.string() },
  handler: (ctx, { endpoint }) => ctx.db.query("pushSubs").withIndex("by_endpoint", (q) => q.eq("endpoint", endpoint)).first(),
});

/** The push service says the sub is gone (404/410). */
export const drop = internalMutation({
  args: { endpoints: v.array(v.string()) },
  handler: async (ctx, { endpoints }) => {
    for (const endpoint of endpoints) {
      const row = await ctx.db.query("pushSubs").withIndex("by_endpoint", (q) => q.eq("endpoint", endpoint)).first();
      if (row) await ctx.db.delete(row._id);
    }
  },
});
