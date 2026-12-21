// ESPN live feed -> LiveState. Free endpoints, no key.
// Scoreboard gives score + clock for every sport; NBA/NFL summaries add ESPN's own
// win probability, which the model blends in.

import { getJson } from "../http";
import type { LiveState, Sport } from "./model";

export interface League {
  sport: "basketball" | "football" | "soccer" | "tennis";
  league: string;
  name: string;
}

export const LEAGUES: League[] = [
  { sport: "basketball", league: "nba", name: "NBA" },
  { sport: "football", league: "nfl", name: "NFL" },
  { sport: "soccer", league: "eng.1", name: "Premier League" },
  { sport: "soccer", league: "esp.1", name: "LaLiga" },
  { sport: "soccer", league: "ita.1", name: "Serie A" },
  { sport: "soccer", league: "ger.1", name: "Bundesliga" },
  { sport: "soccer", league: "tur.1", name: "Super Lig" },
  { sport: "soccer", league: "uefa.champions", name: "Champions League" },
  { sport: "tennis", league: "atp", name: "ATP" },
  { sport: "tennis", league: "wta", name: "WTA" },
];

const BASE = "https://site.api.espn.com/apis/site/v2/sports";

export interface Side {
  id: string;
  name: string;
  abbr: string;
  color?: string;
  logo?: string;
  score: number;
}

export interface Game {
  key: string; // `${league}:${eventId}`
  eventId: string;
  league: League;
  start: number; // unix seconds
  state: "pre" | "in" | "post";
  clock: string; // "Q3 4:12", "67'", "Set 2"
  home: Side;
  away: Side;
  live: LiveState;
  /** Last scoring/card line, for the play feed. */
  lastEvent?: string;
}

interface Comp {
  id: string;
  date?: string;
  status: { clock?: number; displayClock?: string; period?: number; type: { state: "pre" | "in" | "post"; completed: boolean; shortDetail?: string } };
  format?: { regulation?: { periods?: number } };
  details?: { type?: { text?: string }; clock?: { displayValue?: string }; team?: { id: string }; redCard?: boolean; scoringPlay?: boolean; athletesInvolved?: { shortName?: string }[] }[];
  odds?: {
    moneyline?: { home?: { close?: { odds?: string } }; away?: { close?: { odds?: string } } };
    drawOdds?: { moneyLine?: number };
    homeTeamOdds?: { moneyLine?: number };
    awayTeamOdds?: { moneyLine?: number };
  }[];
  competitors: {
    id: string;
    homeAway: "home" | "away";
    score?: string;
    winner?: boolean;
    linescores?: { value: number; winner?: boolean }[];
    team?: { id: string; displayName: string; abbreviation?: string; color?: string; logo?: string };
    athlete?: { displayName: string; shortName?: string; flag?: { href?: string } };
  }[];
}

const REG: Record<string, { periods: number; len: number }> = {
  basketball: { periods: 4, len: 720 },
  football: { periods: 4, len: 900 },
};

/** Fraction of regulation left from ESPN's clock fields. */
export function remainingFraction(sport: Sport, period: number, clock: number): number {
  if (sport === "soccer") return Math.max(0, 5400 - clock) / 5400; // soccer clock counts up
  const r = REG[sport];
  if (!r) return 1;
  if (period > r.periods) return Math.max(0.002, clock / (r.len * r.periods)); // overtime
  const left = (r.periods - period) * r.len + clock;
  return Math.min(1, Math.max(0, left / (r.len * r.periods)));
}

/** American moneyline to implied probability. */
const implied = (ml?: number) => (!ml || !Number.isFinite(ml) ? null : ml < 0 ? -ml / (-ml + 100) : 100 / (ml + 100));

/** Pre-game P(home wins) from bookmaker moneylines, vig removed. Null without odds. */
export function oddsPrior(c: Comp): number | null {
  const o = c.odds?.[0];
  if (!o) return null;
  const h = implied(Number(o.moneyline?.home?.close?.odds ?? o.homeTeamOdds?.moneyLine));
  const a = implied(Number(o.moneyline?.away?.close?.odds ?? o.awayTeamOdds?.moneyLine));
  const d = implied(o.drawOdds?.moneyLine) ?? 0;
  if (h === null || a === null) return null;
  return h / (h + a + d);
}

function clockLabel(sport: Sport, c: Comp): string {
  const s = c.status;
  if (s.type.state !== "in") return s.type.shortDetail ?? "";
  if (sport === "soccer") return s.displayClock ?? "";
  if (sport === "tennis") return `Set ${s.period ?? 1}`;
  const p = s.period ?? 1;
  const q = sport === "basketball" || sport === "football" ? (p > 4 ? "OT" : `Q${p}`) : `P${p}`;
  return `${q} ${s.displayClock ?? ""}`.trim();
}

function side(c: Comp["competitors"][number], sport: Sport, inPlay: boolean): Side {
  if (sport === "tennis") {
    const sets = (c.linescores ?? []).filter((l, i, all) => l.winner && !(inPlay && i === all.length - 1)).length;
    return { id: c.id, name: c.athlete?.displayName ?? "?", abbr: c.athlete?.shortName ?? "?", logo: c.athlete?.flag?.href, score: sets };
  }
  const t = c.team!;
  return { id: t.id, name: t.displayName, abbr: t.abbreviation ?? t.displayName.slice(0, 3).toUpperCase(), color: t.color, logo: t.logo, score: Number(c.score ?? 0) };
}

export function parseCompetition(league: League, eventId: string, c: Comp): Game | null {
  const h = c.competitors.find((x) => x.homeAway === "home");
  const a = c.competitors.find((x) => x.homeAway === "away");
  if (!h || !a) return null;
  const sport = league.sport;
  const inPlay = c.status.type.state === "in";
  const home = side(h, sport, inPlay);
  const away = side(a, sport, inPlay);
  const live: LiveState = {
    sport,
    home: home.score,
    away: away.score,
    remaining: remainingFraction(sport, c.status.period ?? 1, c.status.clock ?? 0),
  };
  const prior = oddsPrior(c);
  if (prior !== null) live.prior = prior;
  if (c.status.type.state === "pre") live.remaining = 1;
  if (c.status.type.state === "post") live.remaining = 0;
  if (sport === "soccer") {
    for (const d of c.details ?? []) {
      if (!d.redCard) continue;
      if (d.team?.id === home.id) live.redHome = (live.redHome ?? 0) + 1;
      else live.redAway = (live.redAway ?? 0) + 1;
    }
  }
  if (sport === "tennis") {
    const periods = c.format?.regulation?.periods ?? 3;
    live.setsToWin = periods >= 5 ? 3 : 2;
    if (inPlay) {
      live.gamesHome = h.linescores?.at(-1)?.value ?? 0;
      live.gamesAway = a.linescores?.at(-1)?.value ?? 0;
    }
  }
  const last = [...(c.details ?? [])].reverse().find((d) => d.scoringPlay || d.redCard);
  const lastEvent = last
    ? `${last.clock?.displayValue ?? ""} ${last.type?.text ?? ""}${last.athletesInvolved?.[0]?.shortName ? ` · ${last.athletesInvolved[0].shortName}` : ""}`.trim()
    : undefined;
  return {
    key: `${league.league}:${c.id ?? eventId}`,
    eventId: c.id ?? eventId,
    league,
    start: Math.floor(Date.parse(c.date ?? "") / 1000) || 0,
    state: c.status.type.state,
    clock: clockLabel(sport, c),
    home,
    away,
    live,
    lastEvent,
  };
}

interface Scoreboard {
  events?: { id: string; date: string; competitions?: Comp[]; groupings?: { competitions: Comp[] }[] }[];
}

/** Every game on today's scoreboard for a league (tennis: every singles match). */
export async function scoreboard(league: League, date?: string): Promise<Game[]> {
  const q = date ? `?dates=${date}` : "";
  const sb = await getJson<Scoreboard>(`${BASE}/${league.sport}/${league.league}/scoreboard${q}`);
  const out: Game[] = [];
  for (const e of sb.events ?? []) {
    const comps = e.groupings ? e.groupings.flatMap((g) => g.competitions) : (e.competitions ?? []);
    for (const c of comps) {
      const g = parseCompetition(league, e.id, { ...c, date: c.date ?? e.date });
      if (g) out.push(g);
    }
  }
  return out;
}

/** ESPN's own live P(home wins) for NBA/NFL, when the summary carries one. */
export async function feedWinProbability(g: Game): Promise<number | undefined> {
  if (g.league.sport !== "basketball" && g.league.sport !== "football") return undefined;
  try {
    const s = await getJson<{ winprobability?: { homeWinPercentage: number }[] }>(
      `${BASE}/${g.league.sport}/${g.league.league}/summary?event=${g.eventId}`,
    );
    const last = s.winprobability?.at(-1)?.homeWinPercentage;
    return typeof last === "number" ? last : undefined;
  } catch {
    return undefined;
  }
}
