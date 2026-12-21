"use client";

import { ViewTransition } from "react";

import { useMomentumSpin } from "@/components/landing/hero-disc";
import { Disc } from "@/components/ui/disc";
import { KickoffBell } from "@/components/ui/kickoff-bell";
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
        <div className="flex items-start gap-8">
          <h1 className="subhead-semibold line-clamp-2 flex-1 text-secondary-label-aa">{question}</h1>
          {game?.state === "pre" && !replay && <KickoffBell marketId={gameId} className="-my-6" />}
        </div>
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
      </div>
      {game && <ScoreRow game={game} live={live} replay={replay} late={late} />}
    </section>
  );
}

function TeamSide({ team, align }: { team: Game["home"]; align: "start" | "end" }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-12", align === "end" && "flex-row-reverse text-right")}>
      {team.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote ESPN crest, images are unoptimized
        <img src={team.logo} alt="" width={40} height={40} className="h-32 w-32 shrink-0 object-contain sm:h-40 sm:w-40" />
      ) : null}
      <div className="min-w-0">
        <p className="body-semibold">{team.abbr}</p>
        <p className="footnote hidden truncate text-secondary-label-aa sm:block">{team.name}</p>
      </div>
    </div>
  );
}

/** Away left, home right; the score and clock sit in the middle. */
function ScoreRow({ game, live, replay, late }: { game: Game; live: boolean; replay: boolean; late?: string | null }) {
  return (
    <div
      className="col-span-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-12 rounded-20 bg-shading px-16 py-16 sm:px-20"
      aria-label={`${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}, ${game.state === "pre" ? "not started" : game.clock}`}
    >
      <TeamSide team={game.away} align="start" />
      <div className="flex flex-col items-center gap-4">
        <span className="flex items-baseline gap-12 text-[clamp(28px,4vw,40px)] font-medium leading-none tracking-[-0.04em] tabular-nums">
          <NumberTicker value={game.away.score} />
          <span className="text-tertiary-label">:</span>
          <NumberTicker value={game.home.score} />
        </span>
        <span className="footnote-semibold tabular flex items-center gap-6 whitespace-nowrap">
          {live && <span className="text-down-text">Live</span>}
          <span className="text-secondary-label-aa">{game.state === "pre" ? "Not started" : game.state === "post" ? "Final" : game.clock}</span>
          {replay && <ReplayChip />}
          {late && <ReplayChip label={late} />}
        </span>
      </div>
      <TeamSide team={game.home} align="end" />
    </div>
  );
}
