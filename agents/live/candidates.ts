// Market candidates from live and upcoming games. One "home wins" market per game,
// opened before kickoff or mid-game, priced by the live model.

import type { Candidate, ResolutionSpec } from "../types";
import { Game, LEAGUES, feedWinProbability, scoreboard } from "./feed";
import { addedTimeProbability, fairProbability } from "./model";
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

const espnSpec = (g: Game, market?: "added-time" | "overtime"): ResolutionSpec => ({
  kind: "espn",
  sport: g.league.sport,
  league: g.league.league,
  eventId: g.eventId,
  teamId: g.home.id,
  teamName: g.home.name,
  ...(market ? { market } : {}),
});
const source = (g: Game) => ({
  sourceName: `ESPN ${g.league.name}`,
  sourceUrl: `https://www.espn.com/${g.league.sport === "football" ? "nfl" : g.league.sport}/game/_/gameId/${g.eventId}`,
});
const clampP = (p: number) => Math.min(0.97, Math.max(0.03, p));

export function candidateFor(g: Game, now: number, feedP?: number): Candidate | null {
  if (g.state === "post" || g.regulationOver) return null;
  if (g.state === "pre" && (g.start - now > 6 * HOUR || g.start < now - HOUR)) return null;
  const closeTime = Math.max(g.start, now) + LENGTH[g.league.sport];
  if (closeTime - now < MIN_LEFT) return null;
  const p = fairProbability({ ...g.live, feedHomeWin: feedP });
  const draws = g.league.sport === "soccer";
  const spec = espnSpec(g);
  return {
    question: `Will ${g.home.name} beat ${g.away.name}?`,
    summary: `${g.league.name}. ${g.state === "in" ? `Live, ${g.clock}, ${g.home.score}-${g.away.score}.` : `Starts ${new Date(g.start * 1000).toUTCString().slice(17, 22)} UTC.`}`,
    category: "sports",
    closeTime,
    priceYes: clampP(p),
    rules: [
      `Resolves YES if ${g.home.name} wins per the official final result on ESPN.`,
      draws ? "A draw resolves NO." : g.league.sport === "tennis" ? "A retirement counts as a loss for the retiring player." : "Overtime counts.",
      g.league.sport === "tennis"
        ? "Prices move live with the game. Trading stops at the final whistle."
        : "Prices move live with the game. Trading stops when regulation ends. Added time and overtime have their own market.",
      "Leveraged positions close at the market price when trading stops; plain positions are held to the result.",
      "If the game is postponed beyond 72 hours or cancelled, the market resolves INVALID and pays the final mark.",
    ],
    resolution: spec,
    ...source(g),
    dedupeKey: `espn:${g.key}`,
    tags: [g.league.name, g.home.abbr, g.away.abbr],
  };
}

/** Soccer, live between `from`' and 88': will anyone score after 90:00? */
export function addedTimeCandidate(g: Game, now: number, from = 60): Candidate | null {
  const minute = 90 * (1 - g.live.remaining);
  if (g.league.sport !== "soccer" || g.state !== "in" || g.regulationOver || minute < from || minute > 88) return null;
  return {
    question: `Goal in added time? ${g.home.name} v ${g.away.name}`,
    summary: `${g.league.name}. Live, ${g.clock}, ${g.home.score}-${g.away.score}. Any goal after 90:00 counts.`,
    category: "sports",
    // Generous: the halt at the final whistle ends it earlier.
    closeTime: now + 75 * 60,
    priceYes: clampP(addedTimeProbability(g.live, g.league.league)),
    rules: [
      "Resolves YES if either team scores after 90:00 (shown as 90'+ on ESPN). Own goals count. Extra time counts; penalty shootouts do not.",
      "Goals ruled out by VAR do not count. The official final score decides.",
      "Prices move live with the game. Trading stops at the final whistle.",
      "If the match is abandoned or cancelled, the market resolves INVALID and pays the final mark.",
    ],
    resolution: espnSpec(g, "added-time"),
    ...source(g),
    dedupeKey: `espn-at:${g.key}`,
    tags: [g.league.name, g.home.abbr, g.away.abbr, "added-time"],
  };
}

/** NBA/NFL tied after regulation: a fresh market for the overtime. */
export function overtimeCandidate(g: Game, now: number, feedP?: number): Candidate | null {
  if ((g.league.sport !== "basketball" && g.league.sport !== "football") || g.state !== "in" || !g.regulationOver) return null;
  return {
    question: `Overtime: will ${g.home.name} beat ${g.away.name}?`,
    summary: `${g.league.name}. Tied ${g.home.score}-${g.away.score} after regulation. A fresh market for overtime.`,
    category: "sports",
    // The program rejects markets closing in under 15 minutes; the halt at the final whistle ends it earlier.
    closeTime: now + 60 * 60,
    priceYes: clampP(fairProbability({ ...g.live, feedHomeWin: feedP })),
    rules: [
      `Resolves YES if ${g.home.name} wins per the official final result on ESPN.`,
      g.league.sport === "football" ? "Every overtime period counts. A tie resolves NO." : "Every overtime period counts.",
      "Prices move live with the game. Trading stops at the final whistle.",
      "If the game is cancelled, the market resolves INVALID and pays the final mark.",
    ],
    resolution: espnSpec(g, "overtime"),
    ...source(g),
    dedupeKey: `espn-ot:${g.key}`,
    tags: [g.league.name, g.home.abbr, g.away.abbr, "overtime"],
  };
}

/** What the 1-min live run opens itself: overtime the moment it starts, added time if the creator missed it. Never for replays. */
export async function lateCandidates(games: Game[], now: number): Promise<Candidate[]> {
  const out: Candidate[] = [];
  for (const g of games) {
    if (g.key.startsWith("replay:")) continue;
    const c = addedTimeCandidate(g, now, 80) ?? (g.regulationOver ? overtimeCandidate(g, now, await feedWinProbability(g)) : null);
    if (c) out.push(c);
  }
  return out;
}

/** Live games first, then the soonest kickoffs. With nothing in play, replays keep the board moving. */
export async function liveCandidates(
  existing: Set<string>,
  max: number,
  openReplays: number,
  now = Math.floor(Date.now() / 1000),
): Promise<Candidate[]> {
  const all = await liveGames();
  const games = [...all].sort((a, b) => (a.state === "in" ? 0 : 1) - (b.state === "in" ? 0 : 1) || a.start - b.start);
  const out: Candidate[] = [];
  for (const g of games) {
    if (out.length >= max) break;
    if (!existing.has(`espn:${g.key}`)) {
      const c = candidateFor(g, now, g.state === "in" && !g.regulationOver ? await feedWinProbability(g) : undefined);
      if (c) out.push(c);
    }
    const at = addedTimeCandidate(g, now);
    if (at && !existing.has(at.dedupeKey) && out.length < max) out.push(at);
  }
  const wantReplays = all.some((g) => g.state === "in") ? 0 : Math.max(0, 2 - openReplays);
  if (wantReplays > 0 && out.length < max) {
    const replayed = (key: string) => [...existing].some((k) => k.startsWith(`replay:${key}:`));
    const sources = await replaySources(replayed);
    // Starts a minute out so the market is created and delegated before the first play.
    for (const r of sources.slice(0, Math.min(wantReplays, max - out.length))) out.push(replayCandidate(r, now + 60));
  }
  return out;
}
