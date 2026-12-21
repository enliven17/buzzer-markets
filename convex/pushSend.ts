"use node";
// Delivers kickoff alerts claimed by push.kickoffs. Only scheduled when there is something to send.

import { v } from "convex/values";
import webpush from "web-push";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { VAPID_PUBLIC_KEY } from "../lib/push";

const payload = v.object({ title: v.string(), body: v.string(), url: v.string() });
const send = v.object({ endpoint: v.string(), p256dh: v.string(), auth: v.string(), payload });
type Send = typeof send.type;

/** Sends all, returns the endpoints the push service says are gone. */
async function deliver(sends: Send[]): Promise<{ ok: number; gone: string[] }> {
  const key = process.env.VAPID_PRIVATE_KEY;
  if (!key) throw new Error("VAPID_PRIVATE_KEY not configured");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://buzzer-markets.vercel.app", VAPID_PUBLIC_KEY, key);
  const gone: string[] = [];
  let ok = 0;
  await Promise.all(
    sends.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(s.payload), { TTL: 900, urgency: "high", timeout: 10_000 });
        ok++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(s.endpoint);
        // Endpoints carry per-user tokens, so log the host only.
        else console.warn(`push to ${new URL(s.endpoint).host} failed: ${status ?? String(e).slice(0, 120)}`);
      }
    }),
  );
  return { ok, gone };
}

export const sendKickoffs = internalAction({
  args: { sends: v.array(send) },
  handler: async (ctx, { sends }) => {
    const { ok, gone } = await deliver(sends);
    if (gone.length) await ctx.runMutation(internal.push.drop, { endpoints: gone });
    return { ok, gone: gone.length };
  },
});

/** Manual check: `npx convex run pushSend:testSend '{"endpoint":"..."}'`. Internal only. */
export const testSend = internalAction({
  args: { endpoint: v.string() },
  handler: async (ctx, { endpoint }) => {
    const sub = await ctx.runQuery(internal.push.byEndpoint, { endpoint });
    if (!sub) return "no such sub";
    const url = sub.marketIds[0] ? `/market/${sub.marketIds[0]}` : "/live";
    const r = await deliver([{ endpoint, p256dh: sub.p256dh, auth: sub.auth, payload: { title: "Test alert", body: "Kickoff alerts work.", url } }]);
    if (r.gone.length) await ctx.runMutation(internal.push.drop, { endpoints: r.gone });
    return r;
  },
});
