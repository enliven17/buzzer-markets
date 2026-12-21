// Market candidates from live and upcoming games. One "home wins" market per game,
// opened before kickoff or mid-game, priced by the live model.

import type { Candidate, ResolutionSpec } from "../types";
import { Game, LEAGUES, feedWinProbability, scoreboard } from "./feed";
import { fairProbability } from "./model";
import { replayCandidate, replaySources } from "./replay";

const HOUR = 3600;
/** Generous game length so trading never closes before the final whistle; `halt` ends it earlier. */
const LENGTH: Record<Game["league"]["sport"], number> = {
  basketball: 3.5 * HOUR,
  football: 4 * HOUR,
  soccer: 2.5 * HOUR,
  tennis: 5 * HOUR,
};
/** The program rejects markets that close in under 15 minutes. */
const MIN_LEFT = 20 * 60;

export async function liveGames(): Promise<Game[]> {
  const boards = await Promise.all(LEAGUES.map((l) => scoreboard(l).catch(() => [] as Game[])));
  return boards.flat();
}

export function candidateFor(g: Game, now: number, feedP?: number): Candidate | null {
  if (g.state === "post") return null;
  if (g.state === "pre" && (g.start - now > 6 * HOUR || g.start < now - HOUR)) return null;
  const closeTime = Math.max(g.start, now) + LENGTH[g.league.sport];
  if (closeTime - now < MIN_LEFT) return null;
  const p = fairProbability({ ...g.live, feedHomeWin: feedP });
  const draws = g.league.sport === "soccer";
  const spec: ResolutionSpec = {
    kind: "espn",
    sport: g.league.sport,
    league: g.league.league,
    eventId: g.eventId,
    teamId: g.home.id,
    teamName: g.home.name,
  };
  return {
    question: `Will ${g.home.name} beat ${g.away.name}?`,
    summary: `${g.league.name}. ${g.state === "in" ? `Live, ${g.clock}, ${g.home.score}-${g.away.score}.` : `Starts ${new Date(g.start * 1000).toUTCString().slice(17, 22)} UTC.`}`,
    category: "sports",
    closeTime,
    priceYes: Math.min(0.97, Math.max(0.03, p)),
    rules: [
      `Resolves YES if ${g.home.name} wins per the official final result on ESPN.`,
      draws ? "A draw resolves NO." : g.league.sport === "tennis" ? "A retirement counts as a loss for the retiring player." : "Overtime counts.",
      "Prices move live with the game. Trading stops at the final whistle.",
      "If the game is postponed beyond 72 hours or cancelled, the market resolves INVALID and pays the final mark.",
    ],
    resolution: spec,
    sourceName: `ESPN ${g.league.name}`,
    sourceUrl: `https://www.espn.com/${g.league.sport === "football" ? "nfl" : g.league.sport}/game/_/gameId/${g.eventId}`,
    dedupeKey: `espn:${g.key}`,
    tags: [g.league.name, g.home.abbr, g.away.abbr],
  };
}

/** Live games first, then the soonest kickoffs. With nothing in play, replays keep the board moving. */
export async function liveCandidates(
  existing: Set<string>,
  max: number,
  openReplays: number,
  now = Math.floor(Date.now() / 1000),
): Promise<Candidate[]> {
  const all = await liveGames();
  const games = all
    .filter((g) => !existing.has(`espn:${g.key}`))
    .sort((a, b) => (a.state === "in" ? 0 : 1) - (b.state === "in" ? 0 : 1) || a.start - b.start);
  const out: Candidate[] = [];
  for (const g of games) {
    if (out.length >= max) break;
    const c = candidateFor(g, now, g.state === "in" ? await feedWinProbability(g) : undefined);
    if (c) out.push(c);
  }
  const wantReplays = all.some((g) => g.state === "in") ? 0 : Math.max(0, 2 - openReplays);
  if (wantReplays > 0 && out.length < max) {
    const sources = (await replaySources()).filter((r) => ![...existing].some((k) => k.startsWith(`replay:${r.base.key}:`)));
    // Starts a minute out so the market is created and delegated before the first play.
    for (const r of sources.slice(0, Math.min(wantReplays, max - out.length))) out.push(replayCandidate(r, now + 60));
  }
  return out;
}
