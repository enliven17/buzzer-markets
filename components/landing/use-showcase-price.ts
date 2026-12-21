"use client";

import { useEffect, useState } from "react";

import { useLivePrice } from "@/hooks/use-live-price";
import type { BoardItem } from "@/lib/data";
import { isLive } from "@/lib/games";
import { clamp } from "@/lib/utils";

/**
 * The price a landing visual shows: the live rollup price for a real market, or, for the
 * demo board shown while nothing is on the board, a local drift so the stage still moves.
 */
export function useShowcasePrice(item: BoardItem, demo: boolean): { price: number; open: number } {
  const indexed = item.market?.yesPrice ?? item.game.fair ?? 0.5;
  const { price } = useLivePrice(demo ? "" : (item.market?.id ?? ""), indexed, isLive(item.game));
  const [walk, setWalk] = useState(indexed);

  useEffect(() => {
    if (!demo || !isLive(item.game)) return;
    // shortcut: demo-only random walk; real markets always take the rollup price above.
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible" && Math.random() > 0.35) setWalk((p) => clamp(p + (Math.random() - 0.5) * 0.05, 0.04, 0.96));
    }, 2_400);
    return () => window.clearInterval(id);
  }, [demo, item.game]);

  return { price: demo ? walk : price, open: indexed };
}
