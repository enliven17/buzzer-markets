import type { Team } from "@/lib/games";
import { cn } from "@/lib/utils";

// DESIGN §5.7 disc artwork: the two team colours split diagonally, crests in opposite
// quadrants, and the record's centre hole. Sized by the parent through `className`.

const NEUTRAL_A = "#b6b6b6";
const NEUTRAL_B = "#7e7e7e";

function Crest({ team, className }: { team: Team; className: string }) {
  if (team.logo) {
    // eslint-disable-next-line @next/next/no-img-element -- remote crest, images are unoptimized anyway
    return <img src={team.logo} alt="" loading="lazy" decoding="async" className={cn("absolute h-[24%] w-[24%] object-contain drop-shadow", className)} />;
  }
  return (
    <span className={cn("absolute flex h-[24%] w-[24%] items-center justify-center font-medium text-white/90 [font-size:max(9px,9cqw)]", className)}>
      {team.abbr.slice(0, 3)}
    </span>
  );
}

export interface DiscProps {
  home?: Team;
  away?: Team;
  className?: string;
  /** Spins slowly while the game is live (hero and scoreboard only). */
  spinning?: boolean;
}

export function Disc({ home, away, className, spinning = false }: DiscProps) {
  const a = home?.color ?? NEUTRAL_A;
  const b = away?.color ?? NEUTRAL_B;
  return (
    <div className={cn("relative aspect-square shrink-0 rounded-full bg-shading shadow-sm [container-type:inline-size]", className)} aria-hidden>
      <div
        className={cn("absolute inset-0 overflow-clip rounded-full border-2 border-black/20", spinning && "animate-spin-slow motion-reduce:animate-none")}
        style={{ background: `linear-gradient(135deg, ${a} 0 50%, ${b} 50% 100%)` }}
      >
        {/* Sheen so the flat split reads as a pressed disc. */}
        <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_40deg,transparent_0deg,rgba(255,255,255,.22)_40deg,transparent_90deg,transparent_180deg,rgba(255,255,255,.16)_220deg,transparent_270deg)]" />
        {home && <Crest team={home} className="left-[16%] top-[16%]" />}
        {away && <Crest team={away} className="bottom-[16%] right-[16%]" />}
      </div>
      <div className="absolute inset-1/3 rounded-full bg-secondary-background">
        <div className="absolute inset-1/4 rounded-full bg-primary-background" />
      </div>
    </div>
  );
}
