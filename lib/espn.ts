// ESPN public game summary: team stats for the mirrored bars and the scoring timeline for the momentum strip.
// Pure parsing, shared by the /api/espn proxy (server) and the market page (client types).

import type { Game } from "@/lib/games";

export const ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports";
export const SPORT_PATH: Record<Game["sport"], string> = { basketball: "basketball", football: "football", soccer: "soccer", tennis: "tennis" };

/** Stat name in ESPN's boxscore, short label, and how to read a number out of its display value. */
const PICK: Record<Game["sport"], { name: string; label: string; read?: (v: string) => number }[]> = {
  basketball: [
    { name: "fieldGoalPct", label: "FG%" },
    { name: "threePointFieldGoalsMade-threePointFieldGoalsAttempted", label: "3PT", read: (v) => Number(v.split("-")[0]) },
    { name: "totalRebounds", label: "Rebounds" },
    { name: "totalTurnovers", label: "Turnovers" },
  ],
  football: [
    { name: "totalYards", label: "Yards" },
    { name: "turnovers", label: "Turnovers" },
    { name: "possessionTime", label: "Possession", read: (v) => v.split(":").reduce((a, x) => a * 60 + Number(x), 0) },
  ],
  soccer: [
    { name: "possessionPct", label: "Possession" },
    { name: "totalShots", label: "Shots" },
    { name: "shotsOnTarget", label: "On target" },
    { name: "yellowCards", label: "Cards" },
  ],
  tennis: [],
};

export interface StatPair {
  label: string;
  away: { value: number; text: string };
  home: { value: number; text: string };
}

export interface MarginPoint {
  /** 0..1 through the scoring timeline. */
  x: number;
  /** Home score minus away score. */
  margin: number;
}

export interface Leader {
  side: "home" | "away";
  name: string;
  headshot?: string;
  /** e.g. "30 PTS  9 REB" from the categories this player leads. */
  line: string;
}

export interface EspnSummary {
  stats: StatPair[];
  margin: MarginPoint[];
  leaders: Leader[];
  /** Last five results per side, oldest first: "W", "L" or "D". */
  form: { home: string[]; away: string[] } | null;
}

interface RawStat {
  name: string;
  displayValue: string;
}
export interface RawSummary {
  boxscore?: { teams?: { homeAway: "home" | "away"; team?: { id?: string; abbreviation?: string }; statistics?: RawStat[] }[] };
  leaders?: { team?: { id?: string }; leaders?: { name: string; leaders?: { displayValue: string; athlete?: { id?: string; displayName?: string; headshot?: { href?: string } } }[] }[] }[];
  lastFiveGames?: { team?: { id?: string }; events?: { gameResult?: string }[] }[];
  plays?: { homeScore?: number; awayScore?: number; scoringPlay?: boolean }[];
  scoringPlays?: { homeScore?: number; awayScore?: number }[];
}

/** ESPN event id from a board key like "nba:401910159" or "replay:nba:401910159". */
export const espnEventId = (key: string) => /(\d{6,})$/.exec(key)?.[1] ?? null;

export function parseSummary(raw: RawSummary, sport: Game["sport"]): EspnSummary {
  const teams = raw.boxscore?.teams ?? [];
  const side = (ha: "home" | "away") => new Map((teams.find((t) => t.homeAway === ha)?.statistics ?? []).map((s) => [s.name, s.displayValue]));
  const home = side("home");
  const away = side("away");
  const stats = PICK[sport].flatMap(({ name, label, read = Number }) => {
    const a = away.get(name);
    const h = home.get(name);
    if (a === undefined || h === undefined) return [];
    const av = read(a);
    const hv = read(h);
    return Number.isFinite(av) && Number.isFinite(hv) ? [{ label, away: { value: av, text: a }, home: { value: hv, text: h } }] : [];
  });
  const scored = (raw.plays?.filter((p) => p.scoringPlay) ?? raw.scoringPlays ?? []).filter((p) => p.homeScore !== undefined && p.awayScore !== undefined);
  const margin = scored.map((p, i) => ({ x: scored.length > 1 ? i / (scored.length - 1) : 0, margin: p.homeScore! - p.awayScore! }));
  const sideOf = new Map(teams.map((t) => [t.team?.id ?? "", t.homeAway]));
  const leaders = leadersOf(raw, sideOf);
  const formOf = (ha: "home" | "away") => raw.lastFiveGames?.find((g) => sideOf.get(g.team?.id ?? "") === ha)?.events?.flatMap((e) => (e.gameResult ? [e.gameResult] : [])) ?? [];
  const fh = formOf("home");
  const fa = formOf("away");
  return { stats, margin, leaders, form: fh.length || fa.length ? { home: [...fh].reverse(), away: [...fa].reverse() } : null };
}

const LABEL: Record<string, string> = {
  points: "PTS",
  rebounds: "REB",
  assists: "AST",
  passingYards: "PASS YDS",
  rushingYards: "RUSH YDS",
  receivingYards: "REC YDS",
  goals: "G",
  assists_soccer: "A",
};

/** Up to two players per side, each with the stat lines of the categories they lead. */
function leadersOf(raw: RawSummary, sideOf: Map<string, "home" | "away">): Leader[] {
  return (raw.leaders ?? []).flatMap((t) => {
    const side = sideOf.get(t.team?.id ?? "");
    if (!side) return [];
    const players = new Map<string, Leader>();
    for (const cat of t.leaders ?? []) {
      const top = cat.leaders?.[0];
      const id = top?.athlete?.id;
      if (!top || !id || !LABEL[cat.name]) continue;
      const cur = players.get(id) ?? { side, name: top.athlete?.displayName ?? "", headshot: top.athlete?.headshot?.href, line: "" };
      players.set(id, { ...cur, line: `${cur.line ? `${cur.line}  ` : ""}${top.displayValue} ${LABEL[cat.name]}` });
    }
    return [...players.values()].slice(0, 2);
  });
}
