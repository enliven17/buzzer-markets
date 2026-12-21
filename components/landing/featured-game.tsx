"use client";

import Link from "next/link";

import { PriceChart } from "@/components/market/price-chart";
import { Probability } from "@/components/market/probability";
import { Disc } from "@/components/ui/disc";
import { LiveDot } from "@/components/ui/live-dot";
import { ReplayChip } from "@/components/ui/replay-chip";
import { useFlash } from "@/hooks/use-flash";
import { useGame, useMarketDetail } from "@/hooks/use-games";
import { useLivePrice } from "@/hooks/use-live-price";
import type { BoardItem } from "@/lib/data";
import { formatCents } from "@/lib/format";
import { isLive, isReplayMarket, lateLabel } from "@/lib/games";
import { cn } from "@/lib/utils";

/** The landing hero: one game in play with its score, the moving price, and one tap to trade. */
export function FeaturedGame({ item }: { item: BoardItem }) {
  const game = useGame(item.game.marketId, item.game) ?? item.game;
  const market = useMarketDetail(item.game.marketId, item.market);
  const indexed = market?.yesPrice ?? game.fair ?? 0.5;
  const { price } = useLivePrice(market?.id ?? "", indexed, isLive(game));
  const flash = useFlash(price);
  const points = market ? [...market.history.filter((p) => p.t >= game.start - 600), { t: (market.history.at(-1)?.t ?? game.start) + 1, p: price, v: 0 }] : [];
  const href = `/market/${game.marketId}`;
  const replay = game.replay || (market ? isReplayMarket(market) : false);
  const late = market ? lateLabel(market) : null;
  const tap =
    "body-semibold tabular flex h-54 flex-1 items-center justify-center rounded-12 transition-[opacity,transform] hover:opacity-80 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-secondary-background-dark";

  return (
    <section aria-label="Featured game" className="flex flex-col gap-20 rounded-32 bg-secondary-background-dark p-20 sm:p-24">
      <div className="flex items-center gap-8">
        <span className="subhead-semibold">{game.leagueName}</span>
        <span className="footnote tabular text-secondary-label-aa">{game.clock}</span>
        {isLive(game) && <LiveDot />}
        {replay && <ReplayChip />}
        {late && <ReplayChip label={late} />}
      </div>
      <div className="flex items-center gap-16">
        <Disc home={game.home} away={game.away} spinning={isLive(game)} className="w-[72px] sm:w-[84px]" />
        <div className="min-w-0 flex-1">
          <Link href={href} className="title line-clamp-2 rounded-8 hover:opacity-80">
            {market?.question ?? `${game.home.name} vs ${game.away.name}`}
          </Link>
          <p className="subhead tabular mt-2 text-secondary-label-aa">
            {game.state === "pre" ? `${game.away.abbr} · ${game.home.abbr}` : `${game.away.abbr} ${game.away.score} · ${game.home.score} ${game.home.abbr}`}
            {game.lastEvent ? ` · ${game.lastEvent}` : ""}
          </p>
        </div>
      </div>
      <Probability price={price} delta={price - (points[0]?.p ?? price)} flash={flash} />
      <PriceChart points={points} compact />
      <div className="flex gap-12">
        <Link href={`${href}?side=yes`} className={cn(tap, "bg-up-tint text-up-text")}>
          Yes {formatCents(price)}
        </Link>
        <Link href={`${href}?side=no`} className={cn(tap, "bg-down-tint text-down-text")}>
          No {formatCents(1 - price)}
        </Link>
      </div>
    </section>
  );
}
