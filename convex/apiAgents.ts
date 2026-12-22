import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/** Hourly faucet budget row. Exempt from cleanup, which only keeps 10 minutes of rows. */
const FAUCET_ALL = "faucet-all";

export const register = internalMutation({
  args: { pubkey: v.string(), name: v.string(), url: v.optional(v.string()), nonce: v.string() },
  handler: async (ctx, { pubkey, name, url, nonce }) => {
    const used = await ctx.db.query("nonces").withIndex("by_pubkey_nonce", (q) => q.eq("pubkey", pubkey).eq("nonce", nonce)).first();
    if (used) throw new Error("nonce already used");
    await ctx.db.insert("nonces", { pubkey, nonce, t: Date.now() });
    const nameKey = name.toLowerCase();
    const taken = await ctx.db.query("apiAgents").withIndex("by_name_key", (q) => q.eq("nameKey", nameKey)).first();
    if (taken && taken.pubkey !== pubkey) throw new Error("that name is taken");
    const row = await ctx.db.query("apiAgents").withIndex("by_pubkey", (q) => q.eq("pubkey", pubkey)).first();
    const now = Date.now();
    // Only signed requests count: unsigned reads name any pubkey and would inflate someone else's count.
    if (row) await ctx.db.patch(row._id, { name, nameKey, url, lastSeenAt: now, requests: row.requests + 1 });
    else await ctx.db.insert("apiAgents", { pubkey, name, nameKey, url, createdAt: now, lastSeenAt: now, requests: 1 });
  },
});

/**
 * Fixed-window rate limit for the public API: per caller and one global bucket,
 * so a loop cannot burn the free plan's action compute.
 */
export const hit = internalMutation({
  /** scope: a separate pair of buckets, so one route's abuse cannot 429 the others. */
  args: { caller: v.string(), perMinute: v.number(), globalPerMinute: v.number(), scope: v.optional(v.string()) },
  handler: async (ctx, { caller, perMinute, globalPerMinute, scope = "" }) => {
    const now = Date.now();
    const windowStart = now - (now % 60_000);
    const buckets = [];
    // Check every bucket before writing any. Denied requests must not allocate
    // a new row for each spoofed caller after the global budget is exhausted.
    for (const [key, max] of [[`${scope}global`, globalPerMinute], [`${scope}ip:${caller}`, perMinute]] as const) {
      const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).first();
      if (row?.windowStart === windowStart && row.count >= max) return false;
      buckets.push({ key, row });
    }
    for (const { key, row } of buckets) {
      if (!row || row.windowStart !== windowStart) {
        if (row) await ctx.db.patch(row._id, { windowStart, count: 1 });
        else await ctx.db.insert("rateLimits", { key, windowStart, count: 1 });
      } else {
        await ctx.db.patch(row._id, { count: row.count + 1 });
      }
    }
    return true;
  },
});

/** Nonces outlive the signed timestamp window; caller buckets expire as well. */
export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - 10 * 60_000;
    for (const row of await ctx.db.query("rateLimits").withIndex("by_window", (q) => q.lt("windowStart", cutoff)).take(2000)) if (row.key !== FAUCET_ALL) await ctx.db.delete(row._id);
    for (const row of await ctx.db.query("nonces").withIndex("by_t", (q) => q.lt("t", cutoff)).take(2000)) await ctx.db.delete(row._id);
  },
});

/**
 * One faucet drip per wallet per window, and at most perHour drips overall: new keypairs are free,
 * so the wallet limit alone does not bound the drain. Returns the limit hit, or null when allowed.
 */
export const faucetHit = internalMutation({
  args: { key: v.string(), windowMs: v.number(), perHour: v.number() },
  handler: async (ctx, { key, windowMs, perHour }) => {
    const now = Date.now();
    const hour = now - (now % 3_600_000);
    const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (row && now - row.windowStart < windowMs) return "wallet";
    const all = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", FAUCET_ALL)).first();
    if (all?.windowStart === hour && all.count >= perHour) return "global";
    if (row) await ctx.db.patch(row._id, { windowStart: now, count: 1 });
    else await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
    if (!all) await ctx.db.insert("rateLimits", { key: FAUCET_ALL, windowStart: hour, count: 1 });
    else await ctx.db.patch(all._id, all.windowStart === hour ? { count: all.count + 1 } : { windowStart: hour, count: 1 });
    return null;
  },
});
