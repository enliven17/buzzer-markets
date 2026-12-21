"use client";

import { motion } from "motion/react";
import { type KeyboardEvent, useId } from "react";

import { NumberTicker } from "@/components/ui/number-ticker";
import { passDiscountBps } from "@/lib/pass";
import { cn } from "@/lib/utils";

export const PERIODS = [
  { n: 1, label: "Monthly" },
  { n: 3, label: "3 months" },
  { n: 12, label: "Yearly" },
] as const;

const SLIDE = { type: "spring", stiffness: 420, damping: 34 } as const;
const cents = (v: number) => (v % 100 === 0 ? String(v / 100) : `${Math.floor(v / 100)}.${String(v % 100).padStart(2, "0")}`);

/**
 * Billing period as a radiogroup with a sliding squircle, then the total rolling between values and
 * a tiny per-period figure. `unit` is the on-chain price of one period in dollars (null: unknown).
 */
export function PlanSelector({ periods, onChange, unit, days }: { periods: number; onChange: (n: number) => void; unit: number | null | undefined; days: number }) {
  const pill = useId();
  const key = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = PERIODS[(i + d + PERIODS.length) % PERIODS.length];
    onChange(next.n);
    (e.currentTarget.parentElement?.children[(i + d + PERIODS.length) % PERIODS.length] as HTMLElement | undefined)?.focus();
  };
  // Cents, discounted like buy_pass on chain.
  const total = unit ? Math.floor((Math.round(unit * 100) * periods * (10_000 - passDiscountBps(periods))) / 10_000) : 0;
  const off = passDiscountBps(periods) / 100;
  return (
    <div className="flex w-full flex-col gap-20">
      <div role="radiogroup" aria-label="Billing period" className="relative grid grid-cols-3 rounded-12 bg-shading p-4">
        {PERIODS.map((p, i) => {
          const on = p.n === periods;
          return (
            <button
              key={p.n}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(p.n)}
              onKeyDown={(e) => key(e, i)}
              className={cn(
                "subhead-semibold relative z-[1] h-44 rounded-12 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current",
                on ? "text-primary-label" : "text-secondary-label-aa hover:text-primary-label",
              )}
            >
              {on && <motion.span layoutId={pill} transition={SLIDE} className="absolute inset-0 -z-[1] rounded-12 bg-primary-background shadow-sm" />}
              {p.label}
              {passDiscountBps(p.n) > 0 && <span className={cn("ml-4 tabular", on ? "text-up-text" : "text-secondary-label-aa")}>-{passDiscountBps(p.n) / 100}%</span>}
            </button>
          );
        })}
      </div>
      <div className="flex items-baseline justify-center gap-12">
        {unit ? (
          <NumberTicker value={total} format={(v) => `$${cents(Math.round(v))}`} className="text-[clamp(44px,8vw,64px)] font-medium leading-none tracking-[-0.05em]" />
        ) : (
          <span className="title text-secondary-label-aa">{unit === undefined ? "Reading price" : "Price unavailable"}</span>
        )}
        {unit && <span className="subhead text-secondary-label-aa">/ {periods * days} days</span>}
      </div>
      {unit && periods > 1 && (
        <span className="footnote tabular -mt-12 text-center text-secondary-label-aa">
          ${cents(Math.floor(total / periods))} each{off > 0 && <span className="text-up-text">, you save ${cents(Math.round(unit * 100) * periods - total)}</span>}
        </span>
      )}
    </div>
  );
}
