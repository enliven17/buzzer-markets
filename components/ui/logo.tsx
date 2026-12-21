import { useId } from "react";

import { LOCKUP, MARK } from "@/brand/mark";
import { cn } from "@/lib/utils";

// The [buzzer] lockup from the brand kit, split into parts so it can collapse to the [b] mark:
// brackets, the disc b, "uzzer". Ink follows currentColor; the disc is the brand's photographed CD.

const startX = (p: string) => Number(p.slice(1).split(/[ LHVA]/)[0]);
const RIGHT_X = 444; // the closing bracket starts at x 444.44 in lockup units
function split(d: string) {
  const subpaths = d.match(/M[^M]*/g) ?? [];
  const pick = (lo: number, hi: number) => subpaths.filter((p) => startX(p) >= lo && startX(p) < hi).join("");
  return { left: pick(-1, 30), b: pick(30, 119), uzzer: pick(119, RIGHT_X), right: pick(RIGHT_X, Infinity) };
}
/** How far the closing bracket moves left when the lockup collapses to the mark. */
export const COLLAPSE_SHIFT = LOCKUP.w - MARK.w;
const [CX, CY] = LOCKUP.disc.cx;
// v2: brackets, stem and letters in ink, the photographed CD over the bowl, cut around the stem.
const PHOTO = split(LOCKUP.photo);
const R = LOCKUP.disc.r;
const [SX, SY, SW, SH] = LOCKUP.stem;
const GAP = R * 0.07;

export interface LogoProps {
  /** Shows [b] instead of [buzzer]. Animates between the two. */
  collapsed?: boolean;
  /** Turns the b's record label continuously (splash, hover is CSS). */
  spinning?: boolean;
  /** "small" for anything under 48px tall, as the brand kit specifies. */
  /** Kept for callers; v2 uses the photo disc at every size. */
  detail?: "full" | "small";
  className?: string;
}

/** Height follows font-size (0.91em, the bracket box at 128 units per em). */
export function Logo({ collapsed = false, spinning = false, className }: LogoProps) {
  const id = useId();
  return (
    <svg
      viewBox={`0 0 ${LOCKUP.w} ${LOCKUP.h}`}
      // Scale by height: the collapsed (narrower) box shows the mark at the same size, not the lockup shrunk.
      preserveAspectRatio="xMinYMid slice"
      aria-hidden
      data-collapsed={collapsed ? "" : undefined}
      className={cn("logo h-[0.91em] overflow-visible", className)}
      style={{ width: `${((collapsed ? MARK.w : LOCKUP.w) / LOCKUP.h) * 0.91}em` }}
      fill="currentColor"
    >
      <defs>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width={LOCKUP.w} height={LOCKUP.h}>
          <rect width={LOCKUP.w} height={LOCKUP.h} fill="#fff" />
          <rect x={SX - GAP} y={SY - GAP} width={SW + 2 * GAP} height={SH + 2 * GAP} fill="#000" />
        </mask>
      </defs>
      <path data-logo="left" d={PHOTO.left} />
      <g mask={`url(#${id}m)`}>
        <g data-logo="label" className={cn("logo-label", spinning && "logo-spin")} style={{ transformOrigin: `${CX}px ${CY}px` }}>
          <image href="/logo-disc.webp" x={CX - R} y={CY - R} width={2 * R} height={2 * R} />
        </g>
      </g>
      <path data-logo="b" d={PHOTO.b} />
      <path data-logo="uzzer" className="logo-uzzer" d={PHOTO.uzzer} />
      <path data-logo="right" className="logo-right" d={PHOTO.right} style={{ ["--shift" as string]: `${-COLLAPSE_SHIFT}px` }} />
    </svg>
  );
}
