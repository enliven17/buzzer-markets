"use client";

import { motion } from "motion/react";

import type { StatPair } from "@/hooks/use-espn-summary";
import type { Game } from "@/lib/games";

const GREY_A = "#8a8a8a";
const GREY_B = "#3a3a3a";

/** Team stats as mirrored bars: away grows left, home grows right, each in its team colour. */
export function GameStats({ game, stats }: { game: Game; stats: StatPair[] | undefined }) {
  return (
    <section aria-labelledby="stats-title" className="flex flex-col gap-16 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <div className="flex items-baseline justify-between">
        <h2 id="stats-title" className="body-semibold">
          Game stats
        </h2>
        <span className="note-mono text-secondary-label-aa">
          {game.away.abbr} {game.home.abbr}
        </span>
      </div>
      {stats === undefined ? (
        <div className="flex flex-col gap-12" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-28 animate-pulse rounded-8 bg-shading" />
          ))}
        </div>
      ) : (
        <dl className="flex flex-col gap-12">
          {stats.map((s, i) => {
            const total = s.away.value + s.home.value || 1;
            return (
              <div key={s.label} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-8 gap-y-4">
                <dd className="note-mono tabular">{s.away.text}</dd>
                <dt className="footnote text-center text-secondary-label-aa">{s.label}</dt>
                <dd className="note-mono tabular text-right">{s.home.text}</dd>
                <div aria-hidden className="col-span-3 grid grid-cols-2 gap-4">
                  <span className="flex h-8 justify-end overflow-hidden rounded-[4px] bg-shading">
                    <motion.span
                      className="block h-full rounded-[4px]"
                      style={{ background: game.away.color ?? GREY_A }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${(s.away.value / total) * 100}%` }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", stiffness: 90, damping: 18, delay: i * 0.05 }}
                    />
                  </span>
                  <span className="flex h-8 overflow-hidden rounded-[4px] bg-shading">
                    <motion.span
                      className="block h-full rounded-[4px]"
                      style={{ background: game.home.color ?? GREY_B }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${(s.home.value / total) * 100}%` }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", stiffness: 90, damping: 18, delay: i * 0.05 }}
                    />
                  </span>
                </div>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}
