import { LOCKUP } from "@/brand/mark";
import { type CSSProperties, type Ref, useId } from "react";

import type { Team } from "@/lib/games";
import { cn } from "@/lib/utils";

// A photographed compact disc (public/discs, one colour cast per NBA palette) with print on the hub ring:
// the matchup over the top, the [buzzer] lockup under it, and both crests. Photo and print turn together around the disc centre (.disc-rotor);
// only the specular sheen stays still above, so the light streaks slide across the surface as it spins.
// Without teams it is a greyscale disc for monochrome chrome. Styles live in app/motion.css (.disc*).

const TEXTURES = ["lal", "bos", "gsw", "den", "nyk", "mia", "dal", "phx"] as const;
type Texture = (typeof TEXTURES)[number];
const BY_ABBR: Record<string, Texture> = {
  LAL: "lal",
  BOS: "bos",
  GSW: "gsw",
  GS: "gsw",
  DEN: "den",
  NYK: "nyk",
  NY: "nyk",
  MIA: "mia",
  DAL: "dal",
  PHX: "phx",
};

/** Stable texture for a matchup: the home team's palette when known, else a hash of both ids. */
export function discTexture(home?: Team, away?: Team): Texture {
  const known = (home && BY_ABBR[home.abbr]) || (away && BY_ABBR[away.abbr]);
  if (known) return known;
  let h = 0;
  for (const c of `${home?.id ?? ""}:${away?.id ?? ""}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TEXTURES[h % TEXTURES.length]!;
}

export interface DiscProps {
  home?: Team;
  away?: Team;
  className?: string;
  /** Turns at a steady pace (CSS). Ignored under reduced motion. */
  spinning?: boolean;
  /** The rotating layer, for callers that drive the angle themselves (hero momentum spin). */
  rotorRef?: Ref<HTMLDivElement>;
  /** Rendered width hint for picking the 400px or 1200px photo. */
  sizes?: string;
  /** Load eagerly (above the fold). */
  priority?: boolean;
  style?: CSSProperties;
}

export function Disc({ home, away, className, spinning = false, rotorRef, sizes = "120px", priority = false, style }: DiscProps) {
  const id = useId();
  const tex = discTexture(home, away);
  const print = home && away ? `${away.abbr}  v  ${home.abbr}  nba` : "trade every play";
  return (
    <div className={cn("disc", className)} style={style} aria-hidden>
      <div className="disc-body">
        <div ref={rotorRef} className={cn("disc-rotor", spinning && "disc-spin")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-optimised webp, images are unoptimized */}
          <img
            src={`/discs/${tex}-400.webp`}
            srcSet={`/discs/${tex}-400.webp 400w, /discs/${tex}-1200.webp 1200w`}
            sizes={sizes}
            alt=""
            draggable={false}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className={cn("disc-photo", !home && !away && "disc-mono")}
          />
          {/* Print, turning with the disc: ring text centred over the top, crests on the data surface. */}
          <svg viewBox="0 0 200 200" className="disc-print">
            <path id={`${id}r`} d="M60.5 100 a39.5 39.5 0 1 1 79 0 a39.5 39.5 0 1 1 -79 0" fill="none" />
            <circle cx="100" cy="100" r="41" fill="none" stroke="#0a0a0a" strokeWidth="14" />
            <circle cx="100" cy="100" r="47.6" fill="none" stroke="rgb(255 255 255 / .4)" strokeWidth=".6" />
            <text className="disc-print-text" fill="#fff" textAnchor="middle">
              <textPath href={`#${id}r`} startOffset="25%">
                {print}
              </textPath>
            </text>
            {/* [buzzer] lockup printed on the bottom of the ring, upright when the disc is at rest. */}
            <svg x={100 - (5.6 * LOCKUP.w) / LOCKUP.h / 2} y={141 - 2.8} height="5.6" width={(5.6 * LOCKUP.w) / LOCKUP.h} viewBox={`0 0 ${LOCKUP.w} ${LOCKUP.h}`} className="disc-print-mark">
              <path d={LOCKUP.small} fill="#fff" />
            </svg>
            {/* Crests printed on the data surface, midway between ring and rim at 9 and 3. */}
            {home?.logo && <image href={home.logo} x="15" y="88" width="24" height="24" className="disc-print-logo" />}
            {away?.logo && <image href={away.logo} x="161" y="88" width="24" height="24" className="disc-print-logo" />}
          </svg>
        </div>
        <div className="disc-sheen" />
      </div>
    </div>
  );
}
