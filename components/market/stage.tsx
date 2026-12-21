"use client";

import { ViewTransition } from "react";

import { useMomentumSpin } from "@/components/landing/hero-disc";
import { Disc } from "@/components/ui/disc";
import { NumberTicker } from "@/components/ui/number-ticker";
import { ReplayChip } from "@/components/ui/replay-chip";
import { chanceTicker, formatSignedPts } from "@/lib/format";
import { type Game, isLive } from "@/lib/games";
import { cn } from "@/lib/utils";

/** The market's header: its record (spin follows the price), the rolling chance and delta, the score and clock. */
export function MarketStage({ game, gameId, question, price, delta, replay, late }: { game: Game | null; gameId: string; question: string; price: number; delta: number; replay: boolean; late?: string | null }) {
  const live = game ? isLive(game) : false;
  const rotor = useMomentumSpin(price, live);
  const dir = delta > 0.0005 ? "up" : delta < -0.0005 ? "down" : null;
  return (
    <section aria-label="Market" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-20 gap-y-16 rounded-32 bg-secondary-background-dark p-16 sm:gap-x-32 sm:p-24">
      <ViewTransition name={`disc-${gameId}`} share="morph" default="none">
        <Disc home={game?.home} away={game?.away} rotorRef={rotor} className="w-[112px] drop-shadow-[0_16px_24px_rgb(0_0_0/.25)] sm:w-[176px]" />
      </ViewTransition>
      <div className="flex min-w-0 flex-col gap-8">
        <h1 className="subhead-semibold line-clamp-2 text-secondary-label-aa">{question}</h1>
        <div className="flex items-baseline gap-12" aria-live="off">
          <ViewTransition name={`price-${gameId}`} share="morph" default="none">
            <NumberTicker {...chanceTicker(price)} suffix="%" className="text-[clamp(52px,9vw,104px)] font-medium leading-[0.9] tracking-[-0.06em]" />
          </ViewTransition>
          <span className={cn("title tabular", dir === "up" ? "text-up-text" : dir === "down" ? "text-down-text" : "text-secondary-label-aa")}>
            <span className="sr-only">{dir === "down" ? "down " : dir === "up" ? "up " : ""}</span>
            {formatSignedPts(delta)}
            <span className="footnote ml-4 text-secondary-label-aa">pts</span>
          </span>
        </div>
        {game && (
          <p className="flex flex-wrap items-baseline gap-x-16 gap-y-4" aria-label={`${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}, ${game.clock}`}>
            <span className="font-mono text-[clamp(24px,3.2vw,36px)] leading-none tracking-[-0.04em]">
              <span className="footnote mr-6 font-sans text-secondary-label-aa">{game.away.abbr}</span>
              <NumberTicker value={game.away.score} />
              <span className="footnote ml-16 mr-6 font-sans text-secondary-label-aa">{game.home.abbr}</span>
              <NumberTicker value={game.home.score} />
            </span>
            <span className="note-mono text-secondary-label-aa">{game.state === "pre" ? "Not started" : game.clock}</span>
            {live && <span className="footnote-semibold text-down-text">Live</span>}
            {replay && <ReplayChip />}
            {late && <ReplayChip label={late} />}
          </p>
        )}
      </div>
    </section>
  );
}
