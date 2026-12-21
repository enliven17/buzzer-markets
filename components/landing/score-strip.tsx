"use client";

import Link from "next/link";

import { Marquee } from "@/components/ui/marquee";
import { useBoardGames } from "@/hooks/use-games";
import type { BoardItem } from "@/lib/data";
import { formatChance } from "@/lib/format";

/** Live strip: away, the Yes price, home. Spacing only, no separators. */
export function ScoreStrip({ initial }: { initial: BoardItem[] }) {
  const games = useBoardGames(initial.map((i) => i.game)).filter((g) => g.state !== "post");
  const price = new Map(initial.map((i) => [i.game.marketId, i.market?.yesPrice ?? i.game.fair]));
  if (games.length === 0) return null;
  return (
    <section aria-label="Live prices" className="py-24">
      <Marquee seconds={Math.max(24, games.length * 8)}>
        {games.map((g) => {
          const p = price.get(g.marketId) ?? g.fair;
          return (
            <Link
              key={g.key}
              href={`/market/${g.marketId}`}
              className="subhead-semibold tabular flex h-44 items-center gap-12 whitespace-nowrap rounded-12 bg-shading px-16 text-secondary-label-aa transition-opacity hover:opacity-80"
            >
              <span>{g.away.abbr}</span>
              <span className="text-primary-label">{p === undefined ? "" : formatChance(p)}</span>
              <span>{g.home.abbr}</span>
            </Link>
          );
        })}
      </Marquee>
    </section>
  );
}
