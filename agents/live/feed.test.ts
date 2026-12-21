import { test } from "node:test";
import { strict as assert } from "node:assert";
import { parseCompetition, remainingFraction, LEAGUES } from "./feed";
import { fairProbability } from "./model";

const nba = LEAGUES.find((l) => l.league === "nba")!;
const epl = LEAGUES.find((l) => l.league === "eng.1")!;
const atp = LEAGUES.find((l) => l.league === "atp")!;
const team = (id: string, ha: "home" | "away", score: string) => ({ id, homeAway: ha, score, team: { id, displayName: `T${id}`, abbreviation: `T${id}` } });

test("remainingFraction per sport", () => {
  assert.equal(remainingFraction("basketball", 1, 720), 1);
  assert.equal(remainingFraction("basketball", 4, 0), 0);
  assert.ok(Math.abs(remainingFraction("basketball", 3, 360) - 0.375) < 1e-9);
  assert.equal(remainingFraction("soccer", 2, 2700), 0.5);
});

test("parses an in-play NBA game into a live state", () => {
  const g = parseCompetition(nba, "1", {
    id: "1",
    date: "2026-12-21T00:00Z",
    status: { clock: 300, displayClock: "5:00", period: 4, type: { state: "in", completed: false } },
    competitors: [team("a", "home", "100"), team("b", "away", "90")],
  })!;
  assert.equal(g.clock, "Q4 5:00");
  assert.equal(g.live.home - g.live.away, 10);
  assert.ok(fairProbability(g.live) > 0.9);
});

test("soccer red cards and tennis sets", () => {
  const s = parseCompetition(epl, "2", {
    id: "2",
    status: { clock: 3000, displayClock: "50'", period: 2, type: { state: "in", completed: false } },
    details: [{ redCard: true, team: { id: "a" } }],
    competitors: [team("a", "home", "1"), team("b", "away", "1")],
  })!;
  assert.equal(s.live.redHome, 1);
  const t = parseCompetition(atp, "3", {
    id: "3",
    status: { period: 2, type: { state: "in", completed: false } },
    format: { regulation: { periods: 3 } },
    competitors: [
      { id: "p1", homeAway: "home", linescores: [{ value: 6, winner: true }, { value: 3 }], athlete: { displayName: "P1" } },
      { id: "p2", homeAway: "away", linescores: [{ value: 4, winner: false }, { value: 2 }], athlete: { displayName: "P2" } },
    ],
  })!;
  assert.deepEqual([t.live.home, t.live.away, t.live.gamesHome, t.live.setsToWin], [1, 0, 3, 2]);
});

test("odds prior removes the vig and the draw", () => {
  const g = parseCompetition(epl, "4", {
    id: "4",
    status: { type: { state: "pre", completed: false } },
    odds: [{ moneyline: { home: { close: { odds: "+105" } }, away: { close: { odds: "+250" } } }, drawOdds: { moneyLine: 275 } }],
    competitors: [team("a", "home", "0"), team("b", "away", "0")],
  })!;
  assert.ok(g.live.prior! > 0.43 && g.live.prior! < 0.47);
  assert.ok(Math.abs(fairProbability(g.live) - g.live.prior!) < 0.08);
});

test("replay plays the timeline back in order and ends final", async () => {
  const { replayGameAt } = await import("./replay");
  const nba2 = LEAGUES.find((l) => l.league === "nba")!;
  const base = parseCompetition(nba2, "9", { id: "9", status: { type: { state: "post", completed: true } }, competitors: [team("a", "home", "0"), team("b", "away", "0")] })!;
  const tl = Array.from({ length: 100 }, (_, i) => ({ homeScore: i, awayScore: 0, period: 1 + Math.floor(i / 25), clock: "1:00", p: 0.5 + i / 220 }));
  assert.equal(replayGameAt(base, tl, 1000, 900, 100).state, "pre");
  const mid = replayGameAt(base, tl, 1000, 1050, 100);
  assert.equal(mid.state, "in");
  assert.equal(mid.home.score, 50);
  assert.ok(Math.abs(mid.live.remaining - 0.5) < 1e-9 && mid.live.feedHomeWin! > 0.7);
  assert.equal(replayGameAt(base, tl, 1000, 1101, 100).state, "post");
});
