// Live game snapshots (Convex `games` table, written by the live oracle) mapped for the UI.

export type Sport = "soccer" | "basketball" | "football" | "tennis";
export type GameState = "pre" | "in" | "post";

export interface Team {
  id: string;
  name: string;
  abbr: string;
  /** "#rrggbb" or undefined. ESPN sends bare hex. */
  color?: string;
  logo?: string;
  score: number;
}

export interface Game {
  key: string;
  /** Market id used in links and Convex lookups. Convex doc id live, mock slug otherwise. */
  marketId: string;
  league: string;
  leagueName: string;
  sport: Sport;
  state: GameState;
  clock: string;
  /** Unix seconds. */
  start: number;
  home: Team;
  away: Team;
  /** Oracle fair YES probability, 0..1. */
  fair?: number;
  lastEvent?: string;
  /** A finished game playing back from its real play-by-play (board key "replay:..."). */
  replay: boolean;
}

export interface Pulse {
  t: number;
  from: number;
  to: number;
  note: string;
}

/** Sport filter and onboarding picks. "soccer" reads as football in copy. */
export const SPORTS: readonly { id: Sport; label: string }[] = [
  { id: "soccer", label: "Football" },
  { id: "basketball", label: "NBA" },
  { id: "football", label: "NFL" },
  { id: "tennis", label: "Tennis" },
];

const SPORT_IDS = new Set<string>(SPORTS.map((s) => s.id));
const STATES = new Set<string>(["pre", "in", "post"]);

function hex(c: unknown): string | undefined {
  if (typeof c !== "string" || !/^#?[0-9a-f]{6}$/i.test(c)) return undefined;
  return c.startsWith("#") ? c : `#${c}`;
}

function toTeam(t: unknown): Team {
  const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name : "?";
  return {
    id: String(o.id ?? name),
    name,
    abbr: typeof o.abbr === "string" ? o.abbr : name.slice(0, 3).toUpperCase(),
    color: hex(o.color),
    logo: typeof o.logo === "string" && o.logo.startsWith("https://") ? o.logo : undefined,
    score: Number.isFinite(Number(o.score)) ? Number(o.score) : 0,
  };
}

/** Untrusted Convex row (home/away are v.any) to a Game, or null when the shape is off. */
export function toGame(row: {
  key: string;
  marketId: string;
  league: string;
  leagueName: string;
  sport: string;
  state: string;
  clock: string;
  start: number;
  home: unknown;
  away: unknown;
  fair?: number;
  lastEvent?: string;
}): Game | null {
  if (!SPORT_IDS.has(row.sport) || !STATES.has(row.state)) return null;
  return {
    key: row.key,
    marketId: row.marketId,
    league: row.league,
    leagueName: row.leagueName,
    sport: row.sport as Sport,
    state: row.state as GameState,
    clock: row.clock,
    start: row.start,
    home: toTeam(row.home),
    away: toTeam(row.away),
    fair: row.fair,
    lastEvent: row.lastEvent,
    replay: row.key.startsWith("replay:"),
  };
}

/** Replay markets: tagged "replay" and asked as "Replay: ...". */
export const isReplayMarket = (m: { tags?: string[]; question: string }) => Boolean(m.tags?.includes("replay")) || m.question.startsWith("Replay:");

export const REPLAY_NOTE = "A finished game playing back from the real play-by-play. Prices follow its live win probability.";

export const isLive = (g: Pick<Game, "state">) => g.state === "in";

/** Short league badge for the 24px avatar. */
export function leagueBadge(g: Pick<Game, "leagueName">): string {
  const words = g.leagueName.split(/\s+/).filter(Boolean);
  if (words.length > 1) return words.map((w) => w[0]).join("").slice(0, 2);
  return g.leagueName.slice(0, 3);
}

export function scoreLine(g: Pick<Game, "home" | "away">): string {
  return `${g.away.abbr} ${g.away.score} · ${g.home.abbr} ${g.home.score}`;
}
