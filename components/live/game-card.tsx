"use client";

import Link from "next/link";
import { ViewTransition } from "react";

import { DeltaChip } from "@/components/ui/delta-chip";
import { Disc } from "@/components/ui/disc";
import { KickoffBell } from "@/components/ui/kickoff-bell";
import { LiveDot } from "@/components/ui/live-dot";
import { LocalTime } from "@/components/ui/local-time";
import { LeagueLogo } from "@/components/ui/league-logo";
import { NumberTicker } from "@/components/ui/number-ticker";
import { ReplayChip } from "@/components/ui/replay-chip";
import { useFlash } from "@/hooks/use-flash";
import { useMarketDetail } from "@/hooks/use-games";
import { useLivePrice } from "@/hooks/use-live-price";
import { chanceTicker, formatCents, formatUsdCompact } from "@/lib/format";
import { type Game, isLive, isReplayMarket, lateLabel } from "@/lib/games";
import type { Market } from "@/lib/types";
import { cn } from "@/lib/utils";

/** DESIGN §9 markets list row: league header, disc card with live %, Yes/No price chips. */
export function GameCard({ game, initialMarket }: { game: Game; initialMarket: Market | null }) {
  const market = useMarketDetail(game.marketId, initialMarket);
  const indexed = market?.yesPrice ?? game.fair ?? 0.5;
  const { price } = useLivePrice(market?.id ?? "", indexed, isLive(game));
  const flash = useFlash(price);
  const delta = (market?.change24h ?? 0) + (price - indexed);
  const live = isLive(game);
  const href = `/market/${game.marketId}`;
  const question = market?.question ?? `${game.home.name} vs ${game.away.name}`;
  const replay = game.replay || (market ? isReplayMarket(market) : false);
  const late = market ? lateLabel(market) : null;

  return (
    <article className="group relative rounded-24 bg-secondary-background-dark transition-[transform,box-shadow] duration-500 [transition-timing-function:cubic-bezier(.22,1,.36,1)] md:rounded-32 md:hover:-translate-y-4 md:hover:shadow-long">
      <header className="flex min-h-48 items-center gap-8 px-20 py-12">
        <LeagueLogo league={game.league} name="" />
        <span className="subhead-semibold truncate">{game.leagueName}</span>
        <span className="footnote tabular text-secondary-label-aa">{live || game.state === "post" ? game.clock : <LocalTime t={game.start} />}</span>
        {live && <LiveDot />}
        {live && !replay && <span className="sr-only">Live</span>}
        {replay && <ReplayChip />}
        {late && <ReplayChip label={late} />}
        <span className="subhead-semibold tabular ml-auto whitespace-nowrap">
          {game.state === "pre" ? (
            <span className="text-secondary-label-aa">
              {game.away.abbr} at {game.home.abbr}
            </span>
          ) : (
            <>
              {game.away.abbr} {game.away.score}
              <span className="ml-8">
                {game.home.abbr} {game.home.score}
              </span>
            </>
          )}
        </span>
        {game.state === "pre" && !replay && <KickoffBell marketId={game.marketId} className="-my-6 -mr-8" />}
      </header>

      <div className="relative px-20">
        <Link href={href} aria-label={question} className="peer absolute inset-x-20 inset-y-0 z-[1] rounded-24 focus-visible:outline-none" />
        <div className="flex items-center gap-16 rounded-24 bg-primary-background p-8 transition-colors peer-hover:bg-hover peer-focus-visible:ring-1 peer-focus-visible:ring-primary-label peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-primary-background peer-active:opacity-60">
          <ViewTransition name={`disc-${game.marketId}`} share="morph" default="none">
            <Disc home={game.home} away={game.away} spinning={isLive(game)} className="w-[84px]" />
          </ViewTransition>
          <div className="flex min-w-0 flex-1 flex-col gap-px">
            <h3 className="body-semibold line-clamp-2">{question}</h3>
            <p className="subhead truncate text-secondary-label-aa">{market ? `${formatUsdCompact(market.volume)} vol, ${market.traders.toLocaleString("en-US")} traders` : "Opening soon"}</p>
          </div>
          <div className="mr-7 flex shrink-0 flex-col items-end gap-2">
            <ViewTransition name={`price-${game.marketId}`} share="morph" default="none">
              <NumberTicker {...chanceTicker(price)} suffix="%" className="title" />
            </ViewTransition>
            <DeltaChip value={delta} flash={flash} className="-mr-8" />
          </div>
        </div>
      </div>

      <footer className="flex min-h-48 items-center gap-8 px-20 py-12">
        <PriceChip href={`${href}?side=yes`} label="Yes" price={price} tone="up" />
        <PriceChip href={`${href}?side=no`} label="No" price={1 - price} tone="down" />
      </footer>
    </article>
  );
}

function PriceChip({ href, label, price, tone }: { href: string; label: string; price: number; tone: "up" | "down" }) {
  return (
    <Link
      href={href}
      className={cn(
        "footnote-semibold tabular inline-flex h-32 items-center gap-4 rounded-12 px-12 transition-[opacity,transform] hover:opacity-80 active:scale-[0.96]",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-primary-background",
        tone === "up" ? "bg-up-tint text-up-text" : "bg-down-tint text-down-text",
      )}
    >
      {label} {formatCents(price)}
    </Link>
  );
}
