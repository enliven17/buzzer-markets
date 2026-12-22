// Kickoff Web Push: the public VAPID key and pure helpers shared by the app, Convex and tests.

/** Public half of the VAPID pair; the private key lives only in Convex env (VAPID_PRIVATE_KEY). */
export const VAPID_PUBLIC_KEY = "BDxfxGpmGLr2nY8tgqPZ55WVcESPQabUPXcsnBzGUwTU2sUZvQGgTttGB2deE8b9VVETveYYuQt8rEO2CAX8xM8";

export const MAX_FOLLOWS = 50;
// shortcut: follow counts subs with a bounded scan and kickoffs reads at most this many; move follows to a (market, sub) table past ~500 real subs.
export const MAX_SUBS = 500;
/** A game snapshot older than this is frozen (its market left the live loop), not live. */
export const STALE_GAME_MS = 10 * 60_000;

/** Push services we deliver to. Anything else would let a client point our sender at any URL. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/];
const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

export interface PushKeys {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** Null when the subscription is usable, else the reason. */
export function subscriptionError({ endpoint, keys }: PushKeys): string | null {
  if (endpoint.length > 1024) return "endpoint too long";
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return "endpoint is not a URL";
  }
  if (url.protocol !== "https:") return "endpoint must be https";
  if (!PUSH_HOSTS.some((h) => h.test(url.hostname))) return "unknown push service";
  // P-256 public key is 65 bytes (87 base64url chars), the auth secret 16 bytes (22 chars).
  if (!B64URL.test(keys.p256dh) || keys.p256dh.length < 86 || keys.p256dh.length > 90) return "bad p256dh";
  if (!B64URL.test(keys.auth) || keys.auth.length < 20 || keys.auth.length > 26) return "bad auth";
  return null;
}

export interface KickoffPayload {
  title: string;
  body: string;
  url: string;
}

export function kickoffPayload(m: { id: string; away: string; home: string; priceYes: number }): KickoffPayload {
  const cents = Math.min(99, Math.max(1, Math.round(m.priceYes * 100)));
  return { title: `${m.away} at ${m.home} is live`, body: `Yes ${cents}¢. Trade every play.`, url: `/market/${m.id}` };
}

/** (sub, market) pairs to notify: followed, now live, and not notified before. */
export function kickoffTargets<S extends string, M extends string>(subs: { id: S; marketIds: M[]; notified?: M[] }[], live: ReadonlySet<M>): { subId: S; marketId: M }[] {
  return subs.flatMap((s) => s.marketIds.filter((m) => live.has(m) && !s.notified?.includes(m)).map((marketId) => ({ subId: s.id, marketId })));
}
