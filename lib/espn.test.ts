import assert from "node:assert/strict";
import { test } from "node:test";

import { espnEventId, parseSummary } from "./espn";

test("event id from board keys", () => {
  assert.equal(espnEventId("nba:401910159"), "401910159");
  assert.equal(espnEventId("replay:eng.1:740123"), "740123");
  assert.equal(espnEventId("nba-bos-lal"), null);
});

test("stats pair by side and scoring timeline", () => {
  const raw = {
    boxscore: {
      teams: [
        {
          homeAway: "away" as const,
          statistics: [
            { name: "fieldGoalPct", displayValue: "48" },
            { name: "threePointFieldGoalsMade-threePointFieldGoalsAttempted", displayValue: "18-41" },
          ],
        },
        {
          homeAway: "home" as const,
          statistics: [
            { name: "fieldGoalPct", displayValue: "42" },
            { name: "threePointFieldGoalsMade-threePointFieldGoalsAttempted", displayValue: "13-38" },
          ],
        },
      ],
    },
    plays: [
      { scoringPlay: true, homeScore: 0, awayScore: 2 },
      { scoringPlay: false, homeScore: 0, awayScore: 2 },
      { scoringPlay: true, homeScore: 3, awayScore: 2 },
    ],
  };
  const s = parseSummary(raw, "basketball");
  assert.deepEqual(
    s.stats.map((x) => [x.label, x.away.value, x.home.value]),
    [
      ["FG%", 48, 42],
      ["3PT", 18, 13],
    ],
  );
  assert.deepEqual(s.margin, [
    { x: 0, margin: -2 },
    { x: 1, margin: 1 },
  ]);
});

test("leaders merge categories per player, form maps to sides", () => {
  const raw = {
    boxscore: {
      teams: [
        { homeAway: "home" as const, team: { id: "1" } },
        { homeAway: "away" as const, team: { id: "2" } },
      ],
    },
    leaders: [
      {
        team: { id: "1" },
        leaders: [
          { name: "points", leaders: [{ displayValue: "30", athlete: { id: "a", displayName: "A One" } }] },
          { name: "rebounds", leaders: [{ displayValue: "9", athlete: { id: "a", displayName: "A One" } }] },
          { name: "assists", leaders: [{ displayValue: "7", athlete: { id: "b", displayName: "B Two" } }] },
        ],
      },
    ],
    lastFiveGames: [{ team: { id: "2" }, events: [{ gameResult: "W" }, { gameResult: "L" }] }],
  };
  const s = parseSummary(raw, "basketball");
  assert.deepEqual(
    s.leaders.map((l) => [l.side, l.name, l.line]),
    [
      ["home", "A One", "30 PTS  9 REB"],
      ["home", "B Two", "7 AST"],
    ],
  );
  assert.deepEqual(s.form, { home: [], away: ["L", "W"] });
});
