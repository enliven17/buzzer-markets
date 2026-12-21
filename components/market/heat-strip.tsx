import type { Pulse } from "@/lib/games";
import type { PricePoint } from "@/lib/types";

const SEGMENTS = 48;
// Yes chance to a fill: green above even, red below, more opaque the further from 50%.
const shade = (p: number) => (p >= 0.5 ? `rgb(46 229 101 / ${(((p - 0.5) / 0.5) * 0.85 + 0.08).toFixed(2)})` : `rgb(255 90 95 / ${(((0.5 - p) / 0.5) * 0.85 + 0.08).toFixed(2)})`);

/** The game so far as a strip of probability shades, with the pulses' key plays marked under it. */
export function HeatStrip({ points, pulses }: { points: PricePoint[]; pulses: Pulse[] }) {
  if (points.length < 2) return <span aria-hidden className="block h-[40px] animate-pulse rounded-12 bg-shading" />;
  const t0 = points[0]!.t;
  const span = Math.max(1, points.at(-1)!.t - t0);
  const cells = Array.from({ length: SEGMENTS }, (_, i) => {
    const t = t0 + ((i + 0.5) / SEGMENTS) * span;
    return (points.findLast((p) => p.t <= t) ?? points[0]!).p;
  });
  const marks = pulses.filter((p) => p.t >= t0 && p.t <= t0 + span);
  return (
    <div className="flex flex-col gap-4" role="img" aria-label="Yes chance over the game, green when Yes leads, red when No leads">
      <div className="flex h-24 gap-[2px] overflow-hidden rounded-12">
        {cells.map((p, i) => (
          <span key={i} className="flex-1" style={{ background: shade(p) }} />
        ))}
      </div>
      <div className="relative h-12">
        {marks.map((m) => (
          <span key={m.t} title={m.note} className="absolute top-0 h-[8px] w-[8px] -translate-x-1/2 rotate-45 rounded-[2px] bg-primary-label" style={{ left: `${((m.t - t0) / span) * 100}%` }} />
        ))}
      </div>
    </div>
  );
}
