"use client";

import { useCallback, useSyncExternalStore } from "react";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { VAPID_PUBLIC_KEY } from "@/lib/push";

/** Followed market ids, mirrored in localStorage so bells render without a round trip. */
const KEY = "buzzer:kickoff";
const listeners = new Set<() => void>();
let ids: string[] | null = null;
const EMPTY: string[] = [];

function read(): string[] {
  if (ids === null) {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      ids = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
    } catch {
      ids = [];
    }
  }
  return ids;
}

function write(next: string[]) {
  ids = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Web Push needs a service worker and PushManager. iOS only has them in home-screen apps; hide there too. */
function supported() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return !ios || matchMedia("(display-mode: standalone)").matches;
}

const noop = () => () => undefined;

function b64urlBytes(s: string) {
  const bin = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function client() {
  const { ConvexHttpClient } = await import("convex/browser");
  return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
}

function subArg(sub: PushSubscription) {
  const j = sub.toJSON();
  return { endpoint: sub.endpoint, keys: { p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" } };
}

export type KickoffResult = "on" | "off" | "denied" | "dismissed";

/** Kickoff alert state for one market, and a toggle that must run inside a click handler. */
export function useKickoff(marketId: string) {
  const ok = useSyncExternalStore(noop, supported, () => false);
  const on = useSyncExternalStore(subscribe, read, () => EMPTY).includes(marketId);

  const toggle = useCallback(async (): Promise<KickoffResult> => {
    const id = marketId as Id<"markets">;
    if (read().includes(marketId)) {
      const sub = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
      if (sub) await (await client()).mutation(api.push.unfollow, { subscription: subArg(sub), marketId: id });
      write(read().filter((m) => m !== marketId));
      return "off";
    }
    // Ask first, while the click's user activation is still fresh.
    const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (perm === "denied") return "denied";
    if (perm !== "granted") return "dismissed";
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlBytes(VAPID_PUBLIC_KEY) }));
    await (await client()).mutation(api.push.follow, { subscription: subArg(sub), marketId: id });
    write([...read().filter((m) => m !== marketId), marketId].slice(-50));
    return "on";
  }, [marketId]);

  return { supported: ok, on, toggle };
}
