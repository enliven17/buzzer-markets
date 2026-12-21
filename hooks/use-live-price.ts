"use client";

import { useEffect, useState } from "react";

import { useLiveMarket } from "@/hooks/use-live-market";
import { CONVEX_ENABLED } from "@/lib/convex";
import { type LiveMarket, subscribeMarket } from "@/lib/live";
import type { PricePoint } from "@/lib/types";
import { clamp } from "@/lib/utils";

const SIM_MS = 3_500;
const MAX_TICKS = 300;

const push = (prev: PricePoint[], p: number): PricePoint[] => {
  const last = prev[prev.length - 1];
  if (last && Math.abs(last.p - p) < 1e-6) return prev;
  return [...prev.slice(-MAX_TICKS), { t: Date.now() / 1000, p, v: 0 }];
};

/**
 * YES price to show right now: the rollup account when the market is on chain (websocket),
 * else the indexed price. Mock live games drift a little so the board moves before a backend exists.
 * `ticks` collects every price seen since mount, for the chart between indexed points.
 */
export function useLivePrice(marketId: string, indexed: number, simulate: boolean): { price: number; live: LiveMarket | null; ticks: PricePoint[] } {
  const live = useLiveMarket(marketId);
  const [sim, setSim] = useState<number | null>(null);
  const [ticks, setTicks] = useState<PricePoint[]>([]);
  const mock = simulate && !CONVEX_ENABLED;

  useEffect(() => {
    if (!marketId) return;
    return subscribeMarket(marketId, (s) => setTicks((prev) => push(prev, s.priceYes)));
  }, [marketId]);

  useEffect(() => {
    if (!mock) return;
    // shortcut: a random walk stands in for the oracle in mock mode only; real prices come from the rollup.
    let p = indexed;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible" || Math.random() < 0.4) return;
      p = clamp(p + (Math.random() - 0.5) * 0.03, 0.03, 0.97);
      setSim(p);
      setTicks((prev) => push(prev, p));
    }, SIM_MS);
    return () => window.clearInterval(id);
  }, [mock, indexed]);

  return { price: live?.priceYes ?? (mock && sim !== null ? sim : indexed), live, ticks };
}
