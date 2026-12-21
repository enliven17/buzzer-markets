"use client";

import { useMemo } from "react";

import { ReplayChip } from "@/components/ui/replay-chip";
import { useFlash } from "@/hooks/use-flash";
import { useGame, useMarketDetail, usePulses } from "@/hooks/use-games";
import { useLivePrice } from "@/hooks/use-live-price";
import { type Game, isLive, isReplayMarket, type Pulse, REPLAY_NOTE } from "@/lib/games";
import type { Market, Side } from "@/lib/types";

import { MobileOrderBar } from "./mobile-order-bar";
import { OrderPanel } from "./order-panel";
import { PriceChart } from "./price-chart";
import { Probability } from "./probability";
import { Pulses } from "./pulses";
import { RulesTrail } from "./rules-trail";
import { Scoreboard } from "./scoreboard";

export interface MarketViewProps {
  /** Id from the URL: a Convex doc id (from the board) or a chain id. */
  routeId: string;
  market: Market;
  game: Game | null;
  pulses: Pulse[];
  serverNow: number;
  initialSide: Side;
}

export function MarketView({ routeId, market: seed, game: seedGame, pulses: seedPulses, serverNow, initialSide }: MarketViewProps) {
  const market = useMarketDetail(routeId, seed) ?? seed;
  // liveData queries take the Convex doc id, which the game row carries.
  const gameId = seedGame?.marketId ?? routeId;
  const game = useGame(gameId, seedGame);
  const pulses = usePulses(gameId, seedPulses);
  const { price, live, ticks } = useLivePrice(market.id, market.yesPrice, game ? isLive(game) : false);
  const flash = useFlash(price);
  const replay = Boolean(game?.replay) || isReplayMarket(market);

  const points = useMemo(() => {
    const from = game ? game.start - 600 : 0;
    const hist = market.history.filter((p) => p.t >= from);
    const lastT = hist.at(-1)?.t ?? 0;
    // Rollup (or simulated) prices since the last indexed point, so the line moves with the number.
    return [...hist, ...ticks.filter((p) => p.t > lastT)];
  }, [market.history, ticks, game]);
  const delta = price - (points[0]?.p ?? price);

  const panel = { market, live, price, serverNow };

  return (
    <>
      <div className="grid gap-32 max-md:pb-[88px] md:grid-cols-[minmax(0,1fr)_390px] md:gap-48">
        <div className="flex min-w-0 flex-col gap-32">
          {game && <Scoreboard game={game} />}
          <div className="flex flex-col gap-8">
            <h1 className="super-title">{market.question}</h1>
            <p className="subhead text-secondary-label-aa">{market.summary}</p>
            {replay && (
              <p className="footnote flex items-start gap-8 text-secondary-label-aa">
                <ReplayChip />
                <span className="pt-2">{REPLAY_NOTE}</span>
              </p>
            )}
          </div>
          <div className="flex flex-col gap-16">
            <Probability price={price} delta={delta} flash={flash} />
            <PriceChart points={points} />
          </div>
          <Pulses pulses={pulses} />
          <RulesTrail market={market} />
          <p className="footnote text-secondary-label-aa">
            How it works: trades run inside an Ephemeral Rollup on Solana devnet, where an oracle re-anchors the price from the live game every few seconds. Your session key signs each trade, so there are no wallet popups.
          </p>
        </div>
        <aside className="max-md:hidden">
          <div className="sticky top-[108px] rounded-20 bg-secondary-background-dark p-24">
            <OrderPanel {...panel} initialSide={initialSide} />
          </div>
        </aside>
      </div>
      <MobileOrderBar {...panel} />
    </>
  );
}
