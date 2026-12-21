"use client";

import { motion } from "motion/react";

import { formatChance, formatSignedPts } from "@/lib/format";
import { quoteBet } from "@/lib/leverage";
import type { LiveMarket } from "@/lib/live";
import type { Market } from "@/lib/types";

const SIZES = [10, 50, 100];

/** Where a $10, $50 or $100 order on each side would move the Yes price, as mirrored bars (No left, Yes right). */
export function OrderDepth({ market, price, live }: { market: Market; price: number; live: LiveMarket | null }) {
  const view = { yesPrice: price, liquidity: market.liquidity };
  const rows = SIZES.map((usd) => {
    const yes = quoteBet(view, "yes", usd, 1, live?.pool).priceAfter;
    const no = 1 - quoteBet(view, "no", usd, 1, live?.pool).priceAfter;
    return { usd, up: yes - price, down: no - price };
  });
  const max = Math.max(0.01, ...rows.flatMap((r) => [Math.abs(r.up), Math.abs(r.down)]));
  return (
    <section aria-labelledby="depth-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <div className="flex items-baseline justify-between">
        <h2 id="depth-title" className="body-semibold">
          Depth
        </h2>
        <span className="note-mono tabular text-secondary-label-aa">{formatChance(price)}</span>
      </div>
      <ul className="flex flex-col gap-8">
        {rows.map((r, i) => (
          <li key={r.usd} className="grid grid-cols-[minmax(0,1fr)_48px_minmax(0,1fr)] items-center gap-8">
            <span className="flex items-center justify-end gap-8">
              <span className="note-mono tabular text-down-text">{formatSignedPts(r.down)}</span>
              <span className="flex h-20 w-full max-w-[160px] justify-end overflow-hidden rounded-[6px] bg-shading">
                <motion.span
                  className="h-full rounded-[6px] bg-down"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(Math.abs(r.down) / max) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 90, damping: 18, delay: i * 0.06 }}
                />
              </span>
            </span>
            <span className="footnote-semibold tabular text-center">${r.usd}</span>
            <span className="flex items-center gap-8">
              <span className="flex h-20 w-full max-w-[160px] overflow-hidden rounded-[6px] bg-shading">
                <motion.span
                  className="h-full rounded-[6px] bg-up"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(Math.abs(r.up) / max) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 90, damping: 18, delay: i * 0.06 }}
                />
              </span>
              <span className="note-mono tabular text-up-text">{formatSignedPts(r.up)}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="footnote flex justify-between text-secondary-label-aa">
        <span>No</span>
        <span>Yes</span>
      </div>
    </section>
  );
}
