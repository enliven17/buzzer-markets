"use client";

import Link from "next/link";

import { DeltaChip } from "@/components/ui/delta-chip";
import { Disc } from "@/components/ui/disc";
import { LiveDot } from "@/components/ui/live-dot";
import { LocalTime } from "@/components/ui/local-time";
import { NumberTicker } from "@/components/ui/number-ticker";
import { ReplayChip } from "@/components/ui/replay-chip";
import { useFlash } from "@/hooks/use-flash";
import { useMarketDetail } from "@/hooks/use-games";
import { useLivePrice } from "@/hooks/use-live-price";
import { formatCents, formatUsdCompact } from "@/lib/format";
import { type Game, isLive, isReplayMarket, leagueBadge } from "@/lib/games";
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

  return (
    <article className="relative border-b border-hover md:rounded-32 md:border md:border-shading">
      <header className="flex min-h-48 items-center gap-8 px-20 py-12">
        <span aria-hidden className="footnote-semibold flex h-24 w-24 items-center justify-center rounded-full bg-shading text-[9px]">
          {leagueBadge(game)}
        </span>
        <span className="subhead-semibold truncate">{game.leagueName}</span>
        <span className="footnote tabular text-secondary-label-aa">{live || game.state === "post" ? game.clock : <LocalTime t={game.start} />}</span>
        {live && <LiveDot />}
        {live && !replay && <span className="sr-only">Live</span>}
        {replay && <ReplayChip />}
        <span className="subhead-semibold tabular ml-auto whitespace-nowrap">
          {game.state === "pre" ? (
            <span className="text-secondary-label-aa">
              {game.away.abbr} · {game.home.abbr}
            </span>
          ) : (
            <>
              {game.away.abbr} {game.away.score} <span className="text-tertiary-label">·</span> {game.home.score} {game.home.abbr}
            </>
          )}
        </span>
      </header>

      <div className="relative px-20">
        <Link href={href} aria-label={question} className="peer absolute inset-x-20 inset-y-0 z-[1] rounded-24 focus-visible:outline-none" />
        <div className="flex items-center gap-16 rounded-24 border border-shading p-8 transition-colors peer-hover:bg-shading peer-focus-visible:ring-1 peer-focus-visible:ring-primary-label peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-primary-background peer-active:opacity-60">
          <Disc home={game.home} away={game.away} className="w-[84px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-px">
            <h3 className="body-semibold line-clamp-2">{question}</h3>
            <p className="subhead truncate text-secondary-label-aa">
              {market ? `${formatUsdCompact(market.volume)} vol · ${market.traders.toLocaleString("en-US")} traders` : "Opening soon"}
            </p>
          </div>
          <div className="mr-7 flex shrink-0 flex-col items-end gap-2">
            <NumberTicker value={price * 100} suffix="%" className="title" />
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
        "footnote-semibold tabular inline-flex h-32 items-center gap-4 rounded-full px-12 transition-[opacity,transform] hover:opacity-80 active:scale-[0.96]",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-primary-background",
        tone === "up" ? "bg-up-tint text-up-text" : "bg-down-tint text-down-text",
      )}
    >
      {label} {formatCents(price)}
    </Link>
  );
}
