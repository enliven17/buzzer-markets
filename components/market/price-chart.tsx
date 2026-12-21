"use client";

import { type PointerEvent, useMemo, useState } from "react";

import { LocalTime } from "@/components/ui/local-time";
import { formatChance } from "@/lib/format";
import type { PricePoint } from "@/lib/types";
import { cn } from "@/lib/utils";

// DESIGN §9 sparkline at chart size. The SVG stretches (non-scaling stroke); dots and the
// scrub label are HTML so they stay round at any width.

const W = 1000;
const H = 240;
const PAD = 12;

function domain(points: PricePoint[]): [number, number] {
  const ps = points.map((p) => p.p);
  const lo = Math.max(0, Math.min(...ps) - 0.06);
  const hi = Math.min(1, Math.max(...ps) + 0.06);
  return hi - lo < 0.2 ? [Math.max(0, (lo + hi) / 2 - 0.1), Math.min(1, (lo + hi) / 2 + 0.1)] : [lo, hi];
}

export function PriceChart({ points, className, compact = false }: { points: PricePoint[]; className?: string; compact?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);

  const geo = useMemo(() => {
    if (points.length < 2) return null;
    const t0 = points[0]!.t;
    const span = Math.max(1, points[points.length - 1]!.t - t0);
    const [lo, hi] = domain(points);
    const x = (t: number) => ((t - t0) / span) * W;
    const y = (p: number) => PAD + (1 - (p - lo) / (hi - lo)) * (H - PAD * 2);
    const xy = points.map((p) => [x(p.t), y(p.p)] as const);
    const line = xy.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join("");
    return { xy, line, area: `${line}L${W} ${H}L0 ${H}Z`, mid: lo < 0.5 && hi > 0.5 ? y(0.5) : null };
  }, [points]);

  if (!geo) {
    return <div className={cn("flex items-center justify-center rounded-20 bg-shading subhead text-secondary-label-aa", compact ? "h-[120px]" : "h-[200px]", className)}>The chart fills in as the game is traded.</div>;
  }

  const first = points[0]!.p;
  const idx = hover ?? points.length - 1;
  const pt = points[idx]!;
  const [px, py] = geo.xy[idx]!;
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
        className={cn("relative touch-pan-y", compact ? "h-[120px] sm:h-[140px]" : "h-[200px] sm:h-[240px]", tone)}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <path d={geo.area} className="fill-shading" />
          {geo.mid !== null && <line x1={0} x2={W} y1={geo.mid} y2={geo.mid} className="stroke-border" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          <path d={geo.line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="transition-colors duration-150" />
          {hover !== null && <line x1={px} x2={px} y1={0} y2={H} className="stroke-border" vectorEffect="non-scaling-stroke" />}
        </svg>
        <span aria-hidden className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2" style={{ left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` }}>
          {hover === null && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none" />}
          <span className="absolute inset-0 rounded-full bg-current" />
        </span>
      </div>
      <figcaption aria-hidden className="footnote tabular mt-8 flex justify-between text-secondary-label-aa">
        <LocalTime t={points[0]!.t} />
        <span className={hover === null ? "" : "text-primary-label"}>{hover === null ? "Now" : <>{formatChance(pt.p)} · <LocalTime t={pt.t} /></>}</span>
      </figcaption>
    </figure>
  );
}
