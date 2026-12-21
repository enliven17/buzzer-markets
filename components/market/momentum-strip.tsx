import type { MarginPoint } from "@/hooks/use-espn-summary";
import { smoothPath } from "@/lib/curve";
import type { Game } from "@/lib/games";

const W = 600;
const H = 80;

/** Score margin over the game as a run chart: above the middle the home side leads, below the away side. */
export function MomentumStrip({ game, margin }: { game: Game; margin: MarginPoint[] | undefined }) {
  const max = Math.max(4, ...(margin ?? []).map((m) => Math.abs(m.margin)));
  const y = (v: number) => H / 2 - (v / max) * (H / 2 - 4);
  const line = smoothPath((margin ?? []).map((m) => [m.x * W, y(m.margin)] as const));
  const last = margin?.at(-1)?.margin ?? 0;
  return (
    <section aria-labelledby="momentum-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <div className="flex items-baseline justify-between">
        <h2 id="momentum-title" className="body-semibold">
          Momentum
        </h2>
        <span className="note-mono tabular text-secondary-label-aa">{last === 0 ? "level" : `${last > 0 ? game.home.abbr : game.away.abbr} +${Math.abs(last)}`}</span>
      </div>
      {margin === undefined ? (
        <span aria-hidden className="h-[80px] animate-pulse rounded-12 bg-shading" />
      ) : (
        <div className="relative h-[80px]">
          <span className="footnote absolute left-0 top-0 text-secondary-label-aa">{game.home.abbr}</span>
          <span className="footnote absolute bottom-0 left-0 text-secondary-label-aa">{game.away.abbr}</span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label={`Score margin, now ${last}`}>
            <defs>
              <clipPath id="mom-top">
                <rect x="0" y="0" width={W} height={H / 2} />
              </clipPath>
              <clipPath id="mom-bottom">
                <rect x="0" y={H / 2} width={W} height={H / 2} />
              </clipPath>
            </defs>
            <path d={`${line}L${W} ${H / 2}L0 ${H / 2}Z`} fill={game.home.color ?? "#8a8a8a"} fillOpacity=".35" clipPath="url(#mom-top)" />
            <path d={`${line}L${W} ${H / 2}L0 ${H / 2}Z`} fill={game.away.color ?? "#3a3a3a"} fillOpacity=".35" clipPath="url(#mom-bottom)" />
            <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      )}
    </section>
  );
}
