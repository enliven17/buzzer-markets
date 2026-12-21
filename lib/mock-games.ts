// Mock live games for local dev without Convex. Market ids match the sports seeds in lib/mock-markets.ts.

import type { Game, Pulse, Team } from "./games";

const logo = (path: string) => `https://a.espncdn.com/i/teamlogos/${path}.png`;
const team = (id: string, name: string, abbr: string, color: string, score: number, logoPath?: string): Team => ({
  id,
  name,
  abbr,
  color,
  score,
  logo: logoPath ? logo(logoPath) : undefined,
});

export function buildMockGames(anchor: number): Game[] {
  const min = 60;
  return [
    {
      replay: false,
      key: "nba:mock-1",
      marketId: "nba-bos-lal",
      league: "nba",
      leagueName: "NBA",
      sport: "basketball",
      state: "in",
      clock: "Q3 4:12",
      start: anchor - 80 * min,
      home: team("13", "Los Angeles Lakers", "LAL", "#552583", 88, "nba/500/lal"),
      away: team("2", "Boston Celtics", "BOS", "#007a33", 84, "nba/500/bos"),
      fair: 0.64,
      lastEvent: "LeBron James makes 26-foot three point jumper",
    },
    {
      replay: false,
      key: "eng.1:mock-2",
      marketId: "epl-che-ars",
      league: "eng.1",
      leagueName: "Premier League",
      sport: "soccer",
      state: "in",
      clock: "67'",
      start: anchor - 75 * min,
      home: team("359", "Arsenal", "ARS", "#ef0107", 1, "soccer/500/359"),
      away: team("363", "Chelsea", "CHE", "#034694", 0, "soccer/500/363"),
      fair: 0.58,
      lastEvent: "Goal, Bukayo Saka 54'",
    },
    {
      replay: false,
      key: "nfl:mock-3",
      marketId: "nfl-buf-kc",
      league: "nfl",
      leagueName: "NFL",
      sport: "football",
      state: "in",
      clock: "Q2 1:48",
      start: anchor - 70 * min,
      home: team("12", "Kansas City Chiefs", "KC", "#e31837", 10, "nfl/500/kc"),
      away: team("2", "Buffalo Bills", "BUF", "#00338d", 14, "nfl/500/buf"),
      fair: 0.47,
      lastEvent: "Josh Allen 12 yard pass to Dalton Kincaid for a touchdown",
    },
    {
      replay: false,
      key: "atp:mock-4",
      marketId: "atp-sin-alc",
      league: "atp",
      leagueName: "ATP",
      sport: "tennis",
      state: "in",
      clock: "Set 2",
      start: anchor - 55 * min,
      home: team("alc", "Carlos Alcaraz", "ALC", "#c60b1e", 0),
      away: team("sin", "Jannik Sinner", "SIN", "#009246", 1),
      fair: 0.52,
      lastEvent: "Alcaraz breaks to lead 4-3",
    },
    {
      replay: false,
      key: "nba:mock-5",
      marketId: "nba-gsw-den",
      league: "nba",
      leagueName: "NBA",
      sport: "basketball",
      state: "pre",
      clock: "Tip-off soon",
      start: anchor + 95 * min,
      home: team("7", "Denver Nuggets", "DEN", "#0e2240", 0, "nba/500/den"),
      away: team("9", "Golden State Warriors", "GSW", "#1d428a", 0, "nba/500/gs"),
      fair: 0.55,
    },
    {
      replay: false,
      key: "eng.1:mock-6",
      marketId: "epl-mci-liv",
      league: "eng.1",
      leagueName: "Premier League",
      sport: "soccer",
      state: "pre",
      clock: "Kick-off soon",
      start: anchor + 150 * min,
      home: team("364", "Liverpool", "LIV", "#c8102e", 0, "soccer/500/364"),
      away: team("382", "Manchester City", "MCI", "#6cabdd", 0, "soccer/500/382"),
      fair: 0.44,
    },
    {
      replay: true,
      key: "replay:nba:mock-7",
      marketId: "replay-mia-nyk",
      league: "nba",
      leagueName: "NBA",
      sport: "basketball",
      state: "in",
      clock: "Q4 6:30",
      start: anchor - 18 * min,
      home: team("18", "New York Knicks", "NY", "#006bb6", 92, "nba/500/ny"),
      away: team("14", "Miami Heat", "MIA", "#98002e", 95, "nba/500/mia"),
      fair: 0.38,
      lastEvent: "Jalen Brunson makes 18-foot pullup jump shot",
    },
  ];
}

const NOTES: Record<string, Array<[number, number, number, string]>> = {
  // minutes ago, from, to, note
  "nba-bos-lal": [
    [3, 0.59, 0.64, "Lakers 9-0 run out of the timeout, lead flips to four."],
    [14, 0.66, 0.6, "Tatum hits back to back threes, Boston within one."],
    [31, 0.52, 0.61, "Davis picks up the third foul for Boston's Porzingis."],
  ],
  "epl-che-ars": [
    [13, 0.44, 0.6, "Saka scores on 54', Arsenal lead with a man advantage in midfield."],
    [40, 0.47, 0.43, "Chelsea dominate the first half hour, two shots on target."],
  ],
  "nfl-buf-kc": [[6, 0.55, 0.47, "Allen to Kincaid for six, Bills lead by four before the half."]],
  "atp-sin-alc": [
    [4, 0.44, 0.52, "Alcaraz breaks in set two after Sinner took the first."],
    [28, 0.55, 0.41, "Sinner closes set one 6-4 on serve."],
  ],
};

export function buildMockPulses(marketId: string, anchor: number): Pulse[] {
  return (NOTES[marketId] ?? []).map(([ago, from, to, note]) => ({ t: anchor - ago * 60, from, to, note }));
}
