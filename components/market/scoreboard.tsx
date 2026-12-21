import { ViewTransition } from "react";

import { LeagueLogo } from "@/components/ui/league-logo";
import { Disc } from "@/components/ui/disc";
import { LiveDot } from "@/components/ui/live-dot";
import { type Game, isLive, type Team } from "@/lib/games";
import { cn } from "@/lib/utils";

function Crest({ team }: { team: Team }) {
  return (
    <span
      aria-hidden
      className="relative flex h-44 w-44 shrink-0 items-center justify-center overflow-hidden rounded-12 bg-shading"
      style={team.color ? { boxShadow: `inset 0 0 0 2px ${team.color}` } : undefined}
    >
      {team.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote crest
        <img src={team.logo} alt="" className="h-28 w-28 object-contain" />
      ) : (
        <span className="footnote-semibold">{team.abbr}</span>
      )}
    </span>
  );
}

function Side({ team, align }: { team: Team; align: "left" | "right" }) {
  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-12", align === "right" && "flex-row-reverse text-right")}>
      <Crest team={team} />
      <div className="min-w-0">
        <p className="body-semibold truncate max-xs:hidden">{team.name}</p>
        <p className="subhead text-secondary-label-aa xs:hidden">{team.abbr}</p>
      </div>
    </div>
  );
}

/** Teams, score, clock and the last play. Away left, home right. */
export function Scoreboard({ game }: { game: Game }) {
  const live = isLive(game);
  return (
    <section aria-label="Scoreboard" className="flex flex-col gap-16 rounded-20 bg-secondary-background-dark px-20 py-16">
      <div className="flex items-center gap-8">
        <LeagueLogo league={game.league} name="" />
        <span className="subhead-semibold">{game.leagueName}</span>
        <span className="footnote tabular text-secondary-label-aa">{game.clock}</span>
        {live && <LiveDot />}
        <span className="sr-only">{live ? "Live" : game.state === "post" ? "Final" : "Not started"}</span>
        {/* Same name as the board card's record, so it morphs into this slot on navigation. */}
        <ViewTransition name={`disc-${game.marketId}`} share="morph" default="none">
          <Disc home={game.home} away={game.away} spinning={live} className="-my-8 ml-auto w-[56px]" />
        </ViewTransition>
      </div>
      <div className="flex items-center gap-12">
        <Side team={game.away} align="left" />
        <p className="large-title tabular shrink-0 whitespace-nowrap" aria-label={`${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}`}>
          {game.state === "pre" ? (
            <span className="text-secondary-label-aa">vs</span>
          ) : (
            <>
              {game.away.score}
              <span className="ml-16">{game.home.score}</span>
            </>
          )}
        </p>
        <Side team={game.home} align="right" />
      </div>
      {game.lastEvent && (
        <p aria-live="polite" className="footnote text-secondary-label-aa">
          <span className="text-primary-label">Last play</span> {game.lastEvent}
        </p>
      )}
    </section>
  );
}
