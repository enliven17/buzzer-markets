"use client";

import Link from "next/link";
import { ViewTransition } from "react";

import { Disc } from "@/components/ui/disc";
import { useBoardGames } from "@/hooks/use-games";
import { type Game, isLive } from "@/lib/games";

/** Other games in play as a row of small spinning records, each linking to its market. */
export function MoreGames({ current, initial }: { current: string; initial: Game[] }) {
  const games = useBoardGames(initial)
    .filter((g) => g.marketId !== current && g.state === "in")
    .slice(0, 8);
  if (games.length === 0) return null;
  return (
    <section aria-labelledby="more-title" className="flex flex-col gap-12">
      <h2 id="more-title" className="body-semibold">
        More games
      </h2>
      <ul className="-mx-16 flex gap-12 overflow-x-auto px-16 pb-4 no-scrollbar sm:mx-0 sm:px-0">
        {games.map((g) => (
          <li key={g.key} className="shrink-0">
            <Link href={`/market/${g.marketId}`} className="group flex w-[88px] flex-col items-center gap-8 rounded-16 p-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current">
              <ViewTransition name={`disc-${g.marketId}`} share="morph" default="none">
                <Disc home={g.home} away={g.away} spinning={isLive(g)} className="w-[72px] transition-transform duration-500 group-hover:scale-105" />
              </ViewTransition>
              <span className="footnote-semibold tabular">{`${g.away.abbr} ${g.home.abbr}`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
