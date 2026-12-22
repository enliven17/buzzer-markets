// Replays: a finished NBA/NFL game played back at speed from ESPN's own
// play-by-play and win-probability timeline, so the board is never empty.
// Clearly labelled in the app; the result is public, it is for practice.

import { getJson } from "../http";
import type { Candidate, ResolutionSpec } from "../types";
import { Game, LEAGUES, League, Side, regulationOver, scoreboard } from "./feed";

export const REPLAY_SECS = 25 * 60;
const BASE = "https://site.api.espn.com/apis/site/v2/sports";

export interface ReplayPoint {
  homeScore: number;
  awayScore: number;
  period: number;
  clock: string;
  p: number;
  text?: string;
  scoring?: boolean;
}

interface Play {
  id: string;
  text?: string;
  homeScore?: number;
  awayScore?: number;
  period?: { number?: number };
  clock?: { displayValue?: string };
  scoringPlay?: boolean;
}
interface HeaderCompetitor {
  id: string;
  homeAway: "home" | "away";
  team: { id: string; displayName: string; abbreviation?: string; color?: string; logos?: { href: string }[]; logo?: string };
}
interface Summary {
  header?: { competitions?: { date?: string; competitors?: HeaderCompetitor[] }[] };
  winprobability?: { homeWinPercentage: number; playId: string }[];
  plays?: Play[];
  drives?: { previous?: { plays?: Play[] }[] };
}

export interface ReplayData {
  base: Game;
  timeline: ReplayPoint[];
}

const cache = new Map<string, ReplayData>();

const sideOf = (c: HeaderCompetitor): Side => ({
  id: c.team.id,
  name: c.team.displayName,
  abbr: c.team.abbreviation ?? c.team.displayName.slice(0, 3).toUpperCase(),
  color: c.team.color,
  logo: c.team.logo ?? c.team.logos?.[0]?.href,
  score: 0,
});

/** Teams plus the win-probability timeline joined to the plays it belongs to. */
export async function replayData(league: League, eventId: string): Promise<ReplayData | null> {
  const key = `${league.league}:${eventId}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = await getJson<Summary>(`${BASE}/${league.sport}/${league.league}/summary?event=${eventId}`);
  const comp = s.header?.competitions?.[0];
  const h = comp?.competitors?.find((c) => c.homeAway === "home");
  const a = comp?.competitors?.find((c) => c.homeAway === "away");
  if (!h || !a) return null;
  const plays = new Map<string, Play>();
  for (const p of s.plays ?? []) plays.set(p.id, p);
  for (const d of s.drives?.previous ?? []) for (const p of d.plays ?? []) plays.set(p.id, p);
  let last: ReplayPoint = { homeScore: 0, awayScore: 0, period: 1, clock: "", p: 0.5 };
  const out: ReplayPoint[] = [];
  for (const w of s.winprobability ?? []) {
    const play = plays.get(w.playId);
    last = {
      homeScore: play?.homeScore ?? last.homeScore,
      awayScore: play?.awayScore ?? last.awayScore,
      period: play?.period?.number ?? last.period,
      clock: play?.clock?.displayValue ?? last.clock,
      p: w.homeWinPercentage,
      text: play?.text,
      scoring: play?.scoringPlay,
    };
    out.push(last);
  }
  if (out.length < 60) return null;
  const base: Game = {
    key: `${league.league}:${eventId}`,
    eventId,
    league,
    start: Math.floor(Date.parse(comp?.date ?? "") / 1000) || 0,
    state: "post",
    clock: "Final",
    home: sideOf(h),
    away: sideOf(a),
    live: { sport: league.sport, home: 0, away: 0, remaining: 1 },
  };
  const data = { base, timeline: out };
  cache.set(key, data);
  return data;
}

/** The game as it looks `now` inside a replay that started at `start`. */
export function replayGameAt(base: Game, timeline: ReplayPoint[], start: number, now: number, duration = REPLAY_SECS): Game {
  const f = Math.min(1, Math.max(0, (now - start) / duration));
  const i = Math.min(timeline.length - 1, Math.floor(f * timeline.length));
  const pt = timeline[Math.max(0, i)];
  const done = f >= 1;
  const lastScore = [...timeline.slice(0, i + 1)].reverse().find((x) => x.scoring);
  const q = pt.period > 4 ? "OT" : `Q${pt.period}`;
  const state = now < start ? "pre" : done ? "post" : "in";
  const [mm, ss] = pt.clock.includes(":") ? pt.clock.split(":").map(Number) : [0, Number(pt.clock)];
  const secs = pt.clock ? mm * 60 + ss : undefined;
  return {
    ...base,
    state,
    regulationOver: state === "in" && regulationOver(base.league.sport, pt.period, secs, pt.clock, pt.homeScore === pt.awayScore),
    clock: done ? "Final" : now < start ? "Replay soon" : `${q} ${pt.clock}`,
    home: { ...base.home, score: pt.homeScore },
    away: { ...base.away, score: pt.awayScore },
    live: { sport: base.league.sport, home: pt.homeScore, away: pt.awayScore, remaining: done ? 0 : 1 - f, feedHomeWin: pt.p },
    lastEvent: lastScore?.text?.slice(0, 80),
  };
}

/** Recently finished NBA/NFL games that have a full timeline. */
/** Finished games with enough play-by-play to replay. [skip] drops games already replayed before they count toward the two per league. */
export async function replaySources(skip: (key: string) => boolean = () => false): Promise<ReplayData[]> {
  const out: ReplayData[] = [];
  for (const lg of LEAGUES.filter((l) => l.sport === "basketball" || l.sport === "football")) {
    const days = [0, 1, 2].map((d) => new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10).replace(/-/g, ""));
    for (const day of days) {
      const games = await scoreboard(lg, day).catch(() => [] as Game[]);
      for (const g of games.filter((x) => x.state === "post" && !skip(x.key))) {
        const data = await replayData(lg, g.eventId).catch(() => null);
        if (data && data.timeline.length >= 120) out.push(data);
        if (out.filter((o) => o.base.league.league === lg.league).length >= 2) break;
      }
      if (out.some((o) => o.base.league.league === lg.league)) break;
    }
  }
  return out;
}

export function replayCandidate({ base: g, timeline }: ReplayData, start: number): Candidate {
  const spec: ResolutionSpec = {
    kind: "espn",
    sport: g.league.sport,
    league: g.league.league,
    eventId: g.eventId,
    teamId: g.home.id,
    teamName: g.home.name,
    replay: { start, duration: REPLAY_SECS },
  };
  return {
    question: `Replay: will ${g.home.name} beat ${g.away.name}?`,
    summary: `${g.league.name} replay. The full game plays back in ${REPLAY_SECS / 60} minutes from the real play-by-play.`,
    category: "sports",
    closeTime: start + REPLAY_SECS + 120,
    priceYes: Math.min(0.95, Math.max(0.05, timeline[0]?.p ?? 0.5)),
    rules: [
      `Resolves YES if ${g.home.name} won the original game per ESPN.`,
      "This is a replay of a finished game. Prices follow the real win probability as the game plays back.",
      "Trading stops when regulation ends in the replay. Overtime still counts toward the result.",
    ],
    resolution: spec,
    sourceName: `ESPN ${g.league.name} replay`,
    sourceUrl: `https://www.espn.com/${g.league.sport === "football" ? "nfl" : "nba"}/game/_/gameId/${g.eventId}`,
    dedupeKey: `replay:${g.key}:${start}`,
    tags: [g.league.name, g.home.abbr, g.away.abbr, "replay"],
  };
}
