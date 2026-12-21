import type { Leader } from "@/lib/espn";
import type { Game } from "@/lib/games";

/** Top players per side from the ESPN summary: headshot, name, the stats they lead. */
export function PlayerLeaders({ game, leaders }: { game: Game; leaders: Leader[] }) {
  if (leaders.length === 0) return null;
  const sides = (["away", "home"] as const).map((s) => ({ s, team: game[s], list: leaders.filter((l) => l.side === s) }));
  return (
    <section aria-labelledby="leaders-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <h2 id="leaders-title" className="body-semibold">
        Leaders
      </h2>
      <div className="grid grid-cols-1 gap-8 xs:grid-cols-2">
        {sides.flatMap(({ s, team, list }) =>
          list.map((l) => (
            <div key={`${s}-${l.name}`} className="flex items-center gap-12 rounded-16 bg-primary-background p-8">
              <span className="relative h-44 w-44 shrink-0 overflow-hidden rounded-12" style={{ background: team.color ?? "#3a3a3a" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- remote headshot */}
                {l.headshot && <img src={l.headshot} alt="" className="absolute inset-x-0 bottom-0 h-full w-full object-cover object-top" />}
              </span>
              <div className="min-w-0">
                <p className="subhead-semibold truncate">{l.name}</p>
                <p className="note-mono tabular truncate text-secondary-label-aa">
                  {team.abbr} {l.line}
                </p>
              </div>
            </div>
          )),
        )}
      </div>
    </section>
  );
}
