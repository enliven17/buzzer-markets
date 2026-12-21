"use client";

import { useMemo, useState } from "react";

import { Segmented } from "@/components/ui/segmented";
import { useEspnSummary } from "@/hooks/use-espn-summary";
import { useGame, useMarketDetail, usePulses } from "@/hooks/use-games";
import { useLivePrice } from "@/hooks/use-live-price";
import { type Game, isLive, isReplayMarket, lateLabel, type Pulse } from "@/lib/games";
import type { Market, Side } from "@/lib/types";

import { ActivityFeed } from "./activity-feed";
import { GameStats } from "./game-stats";
import { HeatStrip } from "./heat-strip";
import { MarketStats } from "./market-stats";
import { OrderDepth } from "./order-depth";
import { PlayerLeaders } from "./player-leaders";
import { ShareCard } from "./share-card";
import { TeamForm } from "./team-form";
import { MobileOrderBar } from "./mobile-order-bar";
import { MomentumStrip } from "./momentum-strip";
import { MoreGames } from "./more-games";
import { OrderPanel } from "./order-panel";
import { PositionCard } from "./position-card";
import { PriceChart } from "./price-chart";
import { Pulses } from "./pulses";
import { RulesTrail } from "./rules-trail";
import { MarketStage } from "./stage";

export interface MarketViewProps {
  /** Id from the URL: a Convex doc id (from the board) or a chain id. */
  routeId: string;
  market: Market;
  game: Game | null;
  pulses: Pulse[];
  serverNow: number;
  initialSide: Side;
  /** Board games for the "more games" row, kept live on the client. */
  others: Game[];
}

type Frame = "1m" | "5m" | "game";
const FRAMES: { value: Frame; label: string }[] = [
  { value: "1m", label: "1m" },
  { value: "5m", label: "5m" },
  { value: "game", label: "Game" },
];
const SPAN: Record<Frame, number> = { "1m": 60, "5m": 300, game: Infinity };

export function MarketView({ routeId, market: seed, game: seedGame, pulses: seedPulses, serverNow, initialSide, others }: MarketViewProps) {
  const market = useMarketDetail(routeId, seed) ?? seed;
  // liveData queries take the Convex doc id, which the game row carries.
  const gameId = seedGame?.marketId ?? routeId;
  const game = useGame(gameId, seedGame);
  const pulses = usePulses(gameId, seedPulses);
  const { price, live, ticks } = useLivePrice(market.id, market.yesPrice, game ? isLive(game) : false);
  const replay = Boolean(game?.replay) || isReplayMarket(market);
  const summary = useEspnSummary(game);
  const [frame, setFrame] = useState<Frame>("game");

  const points = useMemo(() => {
    const from = game ? game.start - 600 : 0;
    const hist = market.history.filter((p) => p.t >= from);
    const lastT = hist.at(-1)?.t ?? 0;
    // Rollup (or simulated) prices since the last indexed point, so the line moves with the number.
    return [...hist, ...ticks.filter((p) => p.t > lastT)];
  }, [market.history, ticks, game]);
  const shown = useMemo(() => {
    const end = points.at(-1)?.t ?? 0;
    const cut = points.filter((p) => p.t >= end - SPAN[frame]);
    return cut.length >= 2 ? cut : points.slice(-2);
  }, [points, frame]);
  const delta = price - (points[0]?.p ?? price);

  const panel = { market, live, price, serverNow };

  return (
    <>
      <div className="grid gap-24 max-md:pb-[88px] md:grid-cols-[minmax(0,1fr)_380px] md:gap-32">
        <div className="flex min-w-0 flex-col gap-12 sm:gap-16">
          <MarketStage game={game} gameId={gameId} question={market.question} price={price} delta={delta} replay={replay} late={lateLabel(market)} />
          <MarketStats market={market} live={live} />
          <section aria-labelledby="chart-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
            <div className="flex items-center justify-between gap-12">
              <h2 id="chart-title" className="body-semibold">
                Price
              </h2>
              <div className="flex items-center gap-8">
                <Segmented label="Timeframe" value={frame} options={FRAMES} onChange={setFrame} size="small" />
                <ShareCard game={game} question={market.question} price={price} />
              </div>
            </div>
            <PriceChart points={shown} markers={pulses} fair={game?.fair} />
            <HeatStrip points={points} pulses={pulses} />
          </section>
          <div className="md:hidden">
            <PositionCard market={market} live={live} />
          </div>
          {game && summary !== null && (
            <div className="grid gap-12 sm:gap-16 lg:grid-cols-2">
              {(summary === undefined || summary.stats.length > 0) && <GameStats game={game} stats={summary?.stats} />}
              <div className="flex flex-col gap-12 sm:gap-16">
                {(summary === undefined || summary.margin.length > 1) && <MomentumStrip game={game} margin={summary?.margin} />}
                {summary?.form && <TeamForm game={game} form={summary.form} />}
                <OrderDepth market={market} price={price} live={live} />
              </div>
            </div>
          )}
          {(!game || summary === null) && <OrderDepth market={market} price={price} live={live} />}
          {game && summary && <PlayerLeaders game={game} leaders={summary.leaders} />}
          <Pulses pulses={pulses} />
          <ActivityFeed marketId={market.id} ticks={points} />
          <MoreGames current={gameId} initial={others} />
          <details className="group rounded-24 bg-secondary-background-dark">
            <summary className="body-semibold flex min-h-[56px] cursor-pointer list-none items-center justify-between rounded-24 px-20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current [&::-webkit-details-marker]:hidden">
              Rules
              <span aria-hidden className="text-secondary-label-aa transition-transform duration-300 group-open:rotate-45">
                +
              </span>
            </summary>
            <div className="px-20 pb-20">
              <RulesTrail market={market} />
            </div>
          </details>
        </div>
        <aside className="max-md:hidden">
          <div className="sticky top-[108px] flex flex-col gap-12">
            <div className="rounded-24 bg-secondary-background-dark p-24">
              <OrderPanel {...panel} initialSide={initialSide} />
            </div>
            <PositionCard market={market} live={live} />
          </div>
        </aside>
      </div>
      <MobileOrderBar {...panel} />
    </>
  );
}
