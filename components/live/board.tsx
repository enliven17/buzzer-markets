"use client";

import { useMemo, useState } from "react";

import { Segmented } from "@/components/ui/segmented";
import { useBoardGames } from "@/hooks/use-games";
import { useSports } from "@/hooks/use-sports";
import type { BoardItem } from "@/lib/data";
import { type Game, type Sport, SPORTS } from "@/lib/games";
import type { Market } from "@/lib/types";

import { GameCard } from "./game-card";

type Filter = "all" | Sport;
const FILTERS = [{ value: "all" as Filter, label: "All" }, ...SPORTS.map((s) => ({ value: s.id as Filter, label: s.label }))];

/** Live board: sport filter, then "Live now" and "Starting soon". Games update through Convex. */
export function Board({ initial }: { initial: BoardItem[] }) {
  const seedGames = useMemo(() => initial.map((i) => i.game), [initial]);
  const markets = useMemo(() => new Map<string, Market | null>(initial.map((i) => [i.game.marketId, i.market])), [initial]);
  const games = useBoardGames(seedGames);
  const [filter, setFilter] = useState<Filter>("all");

  const { sports } = useSports();
  // Sports picked during onboarding come first; the sort is stable, so the board order holds within each group.
  const rank = (g: Game) => (sports.includes(g.sport) ? 0 : 1);
  const shown = games.filter((g) => filter === "all" || g.sport === filter).sort((a, b) => rank(a) - rank(b));
  const replay = (g: Game) => g.replay || Boolean(markets.get(g.marketId)?.question.startsWith("Replay:"));
  const live = shown.filter((g) => g.state === "in" && !replay(g));
  const soon = shown.filter((g) => g.state === "pre" && !replay(g)).sort((a, b) => a.start - b.start);
  const replays = shown.filter((g) => g.state !== "post" && replay(g));

  return (
    <div className="flex flex-col gap-32">
      <div className="no-scrollbar -mx-16 overflow-x-auto px-16 xs:mx-0 xs:px-0">
        <Segmented label="Sport" value={filter} options={FILTERS} onChange={setFilter} size="small" />
      </div>
      <Section title="Live now" games={live} markets={markets} empty="No games in play right now. Starting soon is below." />
      <Section title="Starting soon" games={soon} markets={markets} empty="Nothing scheduled in the next few hours." />
      {replays.length > 0 && <Section title="[replays]" games={replays} markets={markets} empty="" note="Finished games playing back from the real play-by-play, while nothing is in play." />}
    </div>
  );
}

function Section({ title, games, markets, empty, note }: { title: string; games: Game[]; markets: Map<string, Market | null>; empty: string; note?: string }) {
  const id = `section-${title.replace(/[^a-z]+/gi, "-").toLowerCase()}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-12">
      <h2 id={id} className="title flex items-baseline gap-8">
        {title}
        <span className="footnote tabular text-secondary-label-aa">{games.length}</span>
      </h2>
      {note && <p className="subhead -mt-8 text-secondary-label-aa">{note}</p>}
      {games.length === 0 ? (
        <p className="subhead rounded-24 bg-shading px-20 py-24 text-secondary-label-aa">{empty}</p>
      ) : (
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
          {games.map((g, i) => (
            // Staggered entrance; capped so a long board does not wait on its last rows.
            <div key={g.key} className="animate-rise-in" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
              <GameCard game={g} initialMarket={markets.get(g.marketId) ?? null} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
