"use client";

import { useEffect, useState } from "react";

import { useLiveQuery } from "@/hooks/use-convex-live";
import { useNow } from "@/hooks/use-now";
import { api, CONVEX_ENABLED } from "@/lib/convex";
import { cn } from "@/lib/utils";

// Same URL as ENDPOINTS.er in lib/buzzer/client.ts, inlined so the landing does not load web3.js.
const ROLLUP_RPC = "https://devnet-as.magicblock.app";
const PING_MS = 15_000;

/** Round trip of a cheap RPC call to the rollup, every 15s while the tab is visible. */
function useRollupLatency(): number | null | undefined {
  const [ms, setMs] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    let stop = false;
    const ping = async () => {
      if (document.visibilityState !== "visible") return;
      const t0 = performance.now();
      try {
        const res = await fetch(ROLLUP_RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSlot" }) });
        if (!res.ok) throw new Error(String(res.status));
        if (!stop) setMs(Math.round(performance.now() - t0));
      } catch {
        if (!stop) setMs(null);
      }
    };
    void ping();
    const id = window.setInterval(ping, PING_MS);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, []);
  return ms;
}

type Tone = "ok" | "bad" | "idle";
const TONE: Record<Tone, string> = { ok: "text-up-text", bad: "text-down-text", idle: "text-secondary-label-aa" };

/** A small table: network, rollup round trip, the oracle's last write to the board. Colour sits on the value only. */
export function NetworkStatus({ className }: { className?: string }) {
  const latency = useRollupLatency();
  const rows = useLiveQuery(api.liveData.board, {});
  const now = useNow(1_000);
  const beat = rows?.reduce((a, r) => Math.max(a, r.updatedAt), 0) ?? 0;
  const ago = beat && now ? Math.max(0, Math.round(now - beat / 1000)) : null;
  const items: { label: string; value: string; tone: Tone }[] = [
    { label: "Network", value: "Solana devnet", tone: "ok" },
    { label: "Rollup", value: latency ? `${latency} ms` : latency === null ? "unreachable" : "checking", tone: latency ? "ok" : latency === null ? "bad" : "idle" },
    {
      label: "Oracle",
      value: !CONVEX_ENABLED ? "offline in demo" : ago === null ? "idle" : `${ago < 90 ? `${ago}s` : `${Math.round(ago / 60)}m`} ago`,
      tone: ago === null ? "idle" : ago < 120 ? "ok" : "bad",
    },
  ];
  return (
    <dl aria-label="Network status" className={cn("grid w-full max-w-[320px] grid-cols-[auto_1fr] gap-x-24 gap-y-8 rounded-20 bg-secondary-background-dark px-20 py-16", className)}>
      {items.map((i) => (
        <div key={i.label} className="contents">
          <dt className="footnote text-secondary-label-aa">{i.label}</dt>
          <dd className={cn("note-mono tabular text-right", TONE[i.tone])}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
