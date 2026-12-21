import { COLORS, LOCKUP, MARK } from "@/brand/mark";
import { cn } from "@/lib/utils";

// The [buzzer] lockup from the brand kit, split into parts so it can collapse to the [b] mark:
// brackets, the disc b, "uzzer". Ink follows currentColor; the record label keeps the brand up/down.

const startX = (p: string) => Number(p.slice(1).split(/[ LHVA]/)[0]);
const RIGHT_X = 444; // the closing bracket starts at x 444.44 in lockup units
function split(d: string) {
  const subpaths = d.match(/M[^M]*/g) ?? [];
  const pick = (lo: number, hi: number) => subpaths.filter((p) => startX(p) >= lo && startX(p) < hi).join("");
  return { left: pick(-1, 30), b: pick(30, 119), uzzer: pick(119, RIGHT_X), right: pick(RIGHT_X, Infinity) };
}
// The open cuts leave the label area empty; the up/down halves sit in it and can turn.
const FULL = { ...split(LOCKUP.open), up: LOCKUP.up, down: LOCKUP.down };
// Small cut for anything under 48px tall (the header): no label groove, a larger hole.
const SMALL = { ...split(LOCKUP.openSmall), up: LOCKUP.upSmall, down: LOCKUP.downSmall };
/** How far the closing bracket moves left when the lockup collapses to the mark. */
export const COLLAPSE_SHIFT = LOCKUP.w - MARK.w;
const [CX, CY] = LOCKUP.disc.cx;

export interface LogoProps {
  /** Shows [b] instead of [buzzer]. Animates between the two. */
  collapsed?: boolean;
  /** Turns the b's record label continuously (splash, hover is CSS). */
  spinning?: boolean;
  /** "small" for anything under 48px tall, as the brand kit specifies. */
  detail?: "full" | "small";
  className?: string;
}

/** Height follows font-size (0.91em, the bracket box at 128 units per em). */
export function Logo({ collapsed = false, spinning = false, detail = "full", className }: LogoProps) {
  const g = detail === "small" ? SMALL : FULL;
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
      <path data-logo="left" d={g.left} />
      <path data-logo="b" d={g.b} />
      <g data-logo="label" className={cn("logo-label", spinning && "logo-spin")} style={{ transformOrigin: `${CX}px ${CY}px` }}>
        <path fill={COLORS.up} d={g.up} />
        <path fill={COLORS.down} d={g.down} />
      </g>
      <path data-logo="uzzer" className="logo-uzzer" d={g.uzzer} />
      <path data-logo="right" className="logo-right" d={g.right} style={{ ["--shift" as string]: `${-COLLAPSE_SHIFT}px` }} />
    </svg>
  );
}
