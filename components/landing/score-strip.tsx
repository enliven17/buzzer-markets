"use client";

import Link from "next/link";

import { LiveDot } from "@/components/ui/live-dot";
import { Marquee } from "@/components/ui/marquee";
import { useBoardGames } from "@/hooks/use-games";
import type { BoardItem } from "@/lib/data";
import { formatChance } from "@/lib/format";

/** Live score strip: league, score, clock and the Yes price, scrolling. */
export function ScoreStrip({ initial }: { initial: BoardItem[] }) {
  const games = useBoardGames(initial.map((i) => i.game)).filter((g) => g.state !== "post");
  const price = new Map(initial.map((i) => [i.game.marketId, i.market?.yesPrice ?? i.game.fair]));
  if (games.length === 0) return null;
  return (
    <section aria-label="Live scores" className="py-24">
      <Marquee seconds={Math.max(24, games.length * 8)}>
        {games.map((g) => {
          const p = price.get(g.marketId) ?? g.fair;
          return (
            <Link key={g.key} href={`/market/${g.marketId}`} className="subhead-semibold tabular flex h-44 items-center gap-8 whitespace-nowrap rounded-full bg-shading px-16 transition-opacity hover:opacity-80">
              {g.state === "in" && <LiveDot />}
              <span className="text-secondary-label-aa">{g.leagueName}</span>
              {g.state === "pre" ? `${g.away.abbr} · ${g.home.abbr}` : `${g.away.abbr} ${g.away.score} · ${g.home.score} ${g.home.abbr}`}
              <span className="footnote text-secondary-label-aa">{g.clock}</span>
              {p !== undefined && <span className="text-primary-label">{formatChance(p)}</span>}
            </Link>
          );
        })}
      </Marquee>
    </section>
  );
}
