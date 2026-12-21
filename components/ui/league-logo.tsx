import { cn } from "@/lib/utils";

// ESPN's league marks, a light and a dark cut; the theme picks one. Falls back to nothing for leagues without a mark.
const ESPN = "https://a.espncdn.com/i";
const SRC: Record<string, string> = {
  nba: "teamlogos/leagues/500{d}/nba.png",
  nfl: "teamlogos/leagues/500{d}/nfl.png",
  "eng.1": "leaguelogos/soccer/500{d}/23.png",
  "esp.1": "leaguelogos/soccer/500{d}/15.png",
  "ita.1": "leaguelogos/soccer/500{d}/12.png",
  "ger.1": "leaguelogos/soccer/500{d}/10.png",
  "tur.1": "leaguelogos/soccer/500{d}/18.png",
  "uefa.champions": "leaguelogos/soccer/500{d}/2.png",
};

export function LeagueLogo({ league, name, className }: { league: string; name: string; className?: string }) {
  const path = SRC[league];
  if (!path) return null;
  const img = (dark: boolean) => (
    // eslint-disable-next-line @next/next/no-img-element -- remote league marks, tiny, images are unoptimized
    <img
      src={`${ESPN}/${path.replace("{d}", dark ? "-dark" : "")}`}
      alt={name}
      width={24}
      height={24}
      loading="lazy"
      decoding="async"
      className={cn("h-24 w-24 shrink-0 object-contain", dark ? "hidden dark:block" : "dark:hidden", className)}
    />
  );
  return (
    <>
      {img(false)}
      {img(true)}
    </>
  );
}
