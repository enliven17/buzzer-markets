"use client";

import { AnimatePresence, motion } from "motion/react";

import { useLiveActivity } from "@/hooks/use-convex-live";
import { useNow } from "@/hooks/use-now";
import { formatCents, formatTimeAgo, formatUsd } from "@/lib/format";
import type { Activity, PricePoint } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Row {
  id: string;
  side: "yes" | "no" | null;
  size: string;
  price: number;
  t: number;
}

const fromTrade = (a: Activity): Row => ({ id: a.id, side: a.side, size: a.kind === "open" ? formatUsd(a.amount) : a.kind, price: a.price, t: a.t });
// Without trades yet, the rollup's own price ticks stand in so the list shows the market moving.
const fromTick = (p: PricePoint, prev: PricePoint): Row => ({
  id: `tick-${p.t}`,
  side: p.p >= prev.p ? "yes" : "no",
  size: `${p.p >= prev.p ? "+" : ""}${((p.p - prev.p) * 100).toFixed(1)}`,
  price: p.p,
  t: p.t,
});

/** Recent trades on this market (ticks when there are none), newest first, sliding in as they land. */
export function ActivityFeed({ marketId, ticks }: { marketId: string; ticks: PricePoint[] }) {
  const trades = useLiveActivity({ marketId, limit: 8 }, []);
  const now = useNow(5_000);
  const rows = trades.length
    ? trades.slice(0, 8).map(fromTrade)
    : ticks
        .flatMap((p, i) => (i && Math.abs(p.p - ticks[i - 1]!.p) >= 0.0005 ? [fromTick(p, ticks[i - 1]!)] : []))
        .slice(-8)
        .reverse();
  return (
    <section aria-labelledby="activity-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <div className="flex items-baseline justify-between">
        <h2 id="activity-title" className="body-semibold">
          {trades.length ? "Trades" : "Ticks"}
        </h2>
        <span className="note-mono text-secondary-label-aa">live</span>
      </div>
      {rows.length === 0 ? (
        <div className="flex flex-col gap-6" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-[36px] animate-pulse rounded-12 bg-shading" />
          ))}
        </div>
      ) : (
        <ol className="flex flex-col gap-6" aria-live="polite">
          <AnimatePresence initial={false}>
            {rows.map((r) => (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
                className="footnote tabular grid h-[36px] grid-cols-[56px_minmax(0,1fr)_56px_48px] items-center gap-8 rounded-12 bg-primary-background px-12"
              >
                <span className={cn("font-medium", r.side === "yes" ? "text-up-text" : r.side === "no" ? "text-down-text" : "text-secondary-label-aa")}>
                  {trades.length ? (r.side === "yes" ? "Yes" : "No") : r.size}
                </span>
                <span className="truncate text-secondary-label-aa">{trades.length ? r.size : "Yes price"}</span>
                <span>{formatCents(r.price)}</span>
                <span className="text-right text-secondary-label-aa">{now ? formatTimeAgo(r.t, now) : ""}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  );
}
