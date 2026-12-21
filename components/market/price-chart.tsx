"use client";

import { type PointerEvent, useMemo, useState } from "react";

import { LocalTime } from "@/components/ui/local-time";
import { useTweenPoints } from "@/hooks/use-tween-points";
import { smoothPath } from "@/lib/curve";
import { formatChance } from "@/lib/format";
import type { Pulse } from "@/lib/games";
import type { PricePoint } from "@/lib/types";
import { cn } from "@/lib/utils";

// Price chart. The SVG stretches (non-scaling stroke); play markers and the tooltip are HTML so they keep their shape.

const W = 1000;
const H = 240;
const PAD = 12;

function domain(points: PricePoint[]): [number, number] {
  const ps = points.map((p) => p.p);
  const lo = Math.max(0, Math.min(...ps) - 0.06);
  const hi = Math.min(1, Math.max(...ps) + 0.06);
  return hi - lo < 0.2 ? [Math.max(0, (lo + hi) / 2 - 0.1), Math.min(1, (lo + hi) / 2 + 0.1)] : [lo, hi];
}

/** markers: pulses drawn on the curve (hover or focus shows the note). fair: the model price, as a faint level. */
export function PriceChart({ points: target, className, compact = false, markers = [], fair }: { points: PricePoint[]; className?: string; compact?: boolean; markers?: Pulse[]; fair?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const [mark, setMark] = useState<number | null>(null);
  // New ticks and timeframe switches glide; the domain moves with them, so the axis never snaps.
  const points = useTweenPoints(target);

  const geo = useMemo(() => {
    if (points.length < 2) return null;
    const t0 = points[0]!.t;
    const span = Math.max(1, points[points.length - 1]!.t - t0);
    const [lo, hi] = domain(points);
    const x = (t: number) => ((t - t0) / span) * W;
    const y = (p: number) => PAD + (1 - (p - lo) / (hi - lo)) * (H - PAD * 2);
    const xy = points.map((p) => [x(p.t), y(p.p)] as const);
    const line = smoothPath(xy);
    const t1 = points[points.length - 1]!.t;
    const marks = markers
      .filter((m) => m.t >= t0 && m.t <= t1)
      .map((m) => {
        // Sit on the drawn curve: the price of the last point at or before the pulse.
        const at = points.findLast((p) => p.t <= m.t) ?? points[0]!;
        return { m, x: (x(m.t) / W) * 100, y: (y(at.p) / H) * 100 };
      });
    const fy = fair !== undefined && fair >= lo && fair <= hi ? y(fair) : null;
    return { xy, line, area: `${line}L${W} ${H}L0 ${H}Z`, mid: lo < 0.5 && hi > 0.5 ? y(0.5) : null, marks, fy };
  }, [points, markers, fair]);

  if (!geo) {
    return <div aria-label="Chart loading" className={cn("animate-pulse rounded-20 bg-shading", compact ? "h-[120px]" : "h-[260px] sm:h-[320px]", className)} />;
  }

  const first = points[0]!.p;
  const idx = hover ?? points.length - 1;
  const pt = points[idx]!;
  const [px] = geo.xy[idx]!;
  const tone = hover === null ? "text-primary-label" : pt.p >= first ? "text-up" : "text-down";

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const tx = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    geo.xy.forEach(([a], i) => {
      if (Math.abs(a - tx) < Math.abs(geo.xy[best]![0] - tx)) best = i;
    });
    setHover(best);
  };

  return (
    <figure className={cn("relative", className)}>
      <div
        role="img"
        aria-label={`Yes price chart, from ${formatChance(first)} to ${formatChance(points[points.length - 1]!.p)}`}
        className={cn("relative touch-pan-y", compact ? "h-[120px] sm:h-[140px]" : "h-[260px] sm:h-[320px]", tone)}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <path d={geo.area} className="fill-shading" />
          {geo.mid !== null && <line x1={0} x2={W} y1={geo.mid} y2={geo.mid} className="stroke-border" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          <path d={geo.line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="transition-colors duration-150" />
          {geo.fy !== null && <line x1={0} x2={W} y1={geo.fy} y2={geo.fy} className="stroke-secondary-label" strokeOpacity={0.45} vectorEffect="non-scaling-stroke" />}
        </svg>
        {/* Crosshair as HTML so it can glide between points. */}
        <span
          aria-hidden
          className={cn("pointer-events-none absolute inset-y-0 w-px bg-border transition-[left,opacity] duration-150 ease-out", hover === null && "opacity-0")}
          style={{ left: `${(px / W) * 100}%` }}
        />
        {geo.marks.map(({ m, x, y }, i) => (
          <button
            key={m.t}
            type="button"
            aria-label={m.note}
            onPointerEnter={() => setMark(i)}
            onPointerLeave={() => setMark(null)}
            onFocus={() => setMark(i)}
            onBlur={() => setMark(null)}
            onClick={() => setMark(mark === i ? null : i)}
            className="absolute flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-8 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span className="h-[10px] w-[10px] rotate-45 rounded-[2px] bg-primary-label" />
          </button>
        ))}
        {mark !== null && geo.marks[mark] && (
          <span
            className="footnote-semibold pointer-events-none absolute z-[1] -translate-x-1/2 -translate-y-[calc(100%+16px)] whitespace-nowrap rounded-12 bg-primary-label px-10 py-6 text-primary-background"
            style={{ left: `${Math.min(85, Math.max(15, geo.marks[mark].x))}%`, top: `${geo.marks[mark].y}%` }}
          >
            {geo.marks[mark].m.note}
          </span>
        )}
      </div>
      <figcaption aria-hidden className="footnote tabular mt-8 flex justify-between text-secondary-label-aa">
        <LocalTime t={points[0]!.t} />
        <span className={hover === null ? "" : "text-primary-label"}>
          {hover === null ? (
            fair !== undefined ? (
              `Model ${formatChance(fair)}`
            ) : (
              "Now"
            )
          ) : (
            <>
              {formatChance(pt.p)}
              <span className="ml-8">
                <LocalTime t={pt.t} />
              </span>
            </>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
