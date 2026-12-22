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

const nfl = LEAGUES.find((l) => l.league === "nfl")!;
const soccerAt = (clock: number, display: string, period = 2, score: [string, string] = ["1", "0"], details: unknown[] = []) =>
  parseCompetition(epl, "20", {
    id: "20",
    status: { clock, displayClock: display, period, type: { state: "in", completed: false } },
    details: details as never,
    competitors: [team("a", "home", score[0]), team("b", "away", score[1])],
  })!;
const nbaAt = (period: number, clock: number, score: [string, string]) =>
  parseCompetition(nba, "21", {
    id: "21",
    status: { clock, displayClock: "", period, type: { state: "in", completed: false } },
    competitors: [team("a", "home", score[0]), team("b", "away", score[1])],
  })!;

test("regulation end: soccer from 90:00, NBA/NFL in OT or a tied Q4 at 0:00", async () => {
  const { regulationOver, soccerMinute } = await import("./feed");
  assert.equal(soccerAt(5300, "88'").regulationOver, false);
  assert.equal(soccerAt(2700, "45'+2'", 1).regulationOver, false);
  assert.equal(soccerAt(5400, "90'+2'").regulationOver, true);
  assert.equal(regulationOver("soccer", 2, 5340, "90'+1'"), true);
  assert.equal(regulationOver("soccer", 3, 0), true);
  assert.equal(nbaAt(4, 30, ["100", "100"]).regulationOver, false);
  assert.equal(nbaAt(4, 0, ["100", "98"]).regulationOver, false);
  assert.equal(nbaAt(4, 0, ["100", "100"]).regulationOver, true);
  assert.equal(nbaAt(5, 300, ["100", "100"]).regulationOver, true);
  assert.equal(regulationOver("football", 5, 600), true);
  assert.equal(regulationOver("football", 4, undefined, "", true), false);
  assert.equal(regulationOver("tennis", 9, 0, "", true), false);
  assert.deepEqual(["90'+5'", "45'+3'", "105'", "89'", "HT"].map(soccerMinute), [95, 48, 105, 89, NaN]);
});

test("main market halt price at 90' still counts added time, not 0/1", () => {
  const g = soccerAt(5400, "90'+2'");
  assert.ok(g.live.addedLeft === 3 && g.live.remaining > 0);
  const p = fairProbability(g.live);
  assert.ok(p > 0.85 && p < 0.99, `p=${p}`);
  const ot = nbaAt(5, 300, ["100", "100"]);
  assert.ok(Math.abs(fairProbability(ot.live) - 0.5) < 0.1);
});

test("added-time state: minutes left and goals after 90:00", () => {
  assert.equal(soccerAt(4200, "70'").live.addedLeft, 5);
  assert.equal(soccerAt(5400, "90'+6'").live.addedLeft, 0.5);
  assert.equal(soccerAt(5400, "90'", 2).live.addedLeft, 5);
  assert.equal(soccerAt(6300, "105'", 3).live.addedLeft, 17);
  const goal = (d: string, extra = {}) => ({ scoringPlay: true, clock: { displayValue: d }, team: { id: "a" }, ...extra });
  assert.equal(soccerAt(5400, "90'+3'", 2, ["1", "0"], [goal("89'")]).live.lateGoal, false);
  assert.equal(soccerAt(5400, "90'+3'", 2, ["2", "0"], [goal("89'"), goal("90'+2'")]).live.lateGoal, true);
  assert.equal(soccerAt(5400, "90'+3'", 2, ["0", "0"], [goal("45'+3'")]).live.lateGoal, false);
});

test("replay main market halts in overtime", async () => {
  const { replayGameAt } = await import("./replay");
  const base = parseCompetition(nba, "9", { id: "9", status: { type: { state: "post", completed: true } }, competitors: [team("a", "home", "0"), team("b", "away", "0")] })!;
  const tl = Array.from({ length: 100 }, (_, i) => ({ homeScore: 90, awayScore: 90, period: i < 80 ? 4 : 5, clock: i < 80 ? "1:00" : "4:00", p: 0.5 }));
  assert.equal(replayGameAt(base, tl, 1000, 1050, 100).regulationOver, false);
  assert.equal(replayGameAt(base, tl, 1000, 1090, 100).regulationOver, true);
  const tied = [{ homeScore: 90, awayScore: 90, period: 4, clock: "0:00", p: 0.5 }];
  assert.equal(replayGameAt(base, tied, 1000, 1010, 100).regulationOver, true);
});

// Real ESPN details (Premier League, 2026-12-20): 2-2 with a 90'+5' equaliser, and 1-1 with nothing after 89'.
const AT_FIXTURE = {
  late: [
    { clock: { value: 1054, displayValue: "18'" }, scoringPlay: true, ownGoal: false },
    { clock: { value: 2700, displayValue: "45'+3'" }, scoringPlay: true, ownGoal: false },
    { clock: { value: 3236, displayValue: "54'" }, scoringPlay: true, ownGoal: false },
    { clock: { value: 5400, displayValue: "90'+5'" }, scoringPlay: true, ownGoal: false },
  ],
  none: [
    { clock: { value: 2700, displayValue: "45'+1'" }, scoringPlay: true },
    { clock: { value: 5311, displayValue: "89'" }, scoringPlay: true },
    { clock: { value: 5400, displayValue: "90'+3'" }, scoringPlay: false, redCard: true },
  ],
};

test("added-time resolution from ESPN details", async () => {
  const { addedTimeGoal } = await import("../sources/sports");
  assert.equal(addedTimeGoal(AT_FIXTURE.late, 4), true);
  assert.equal(addedTimeGoal(AT_FIXTURE.none, 2), false);
  // own goal in added time counts
  assert.equal(addedTimeGoal([{ scoringPlay: true, clock: { displayValue: "90'+1'" }, ownGoal: true } as never], 1), true);
  // VAR: the late goal stayed in details but left the final score
  assert.equal(addedTimeGoal(AT_FIXTURE.late, 3), false);
  // extra time counts, shootout kicks do not
  assert.equal(addedTimeGoal([{ scoringPlay: true, clock: { displayValue: "112'" } }], 1), true);
  assert.equal(addedTimeGoal([{ scoringPlay: true, shootout: true, clock: { displayValue: "120'" } }], 0), false);
});

test("candidate windows: added time 60'-88', overtime in OT, no main market after regulation", async () => {
  const { addedTimeCandidate, candidateFor, lateCandidates, overtimeCandidate } = await import("./candidates");
  const now = 1_800_000_000;
  assert.equal(addedTimeCandidate(soccerAt(3000, "50'"), now), null);
  const at = addedTimeCandidate(soccerAt(4200, "70'"), now)!;
  assert.equal(at.dedupeKey, "espn-at:eng.1:20");
  assert.ok(at.tags!.includes("added-time") && at.question === "Goal in added time? Ta v Tb");
  assert.equal(at.resolution.kind === "espn" && at.resolution.market, "added-time");
  assert.ok(at.closeTime - now >= 20 * 60 && at.priceYes > 0.1 && at.priceYes < 0.2);
  assert.equal(addedTimeCandidate(soccerAt(5340, "89'"), now), null);
  assert.equal(addedTimeCandidate(soccerAt(5400, "90'+1'"), now), null);
  assert.equal(addedTimeCandidate(soccerAt(4500, "75'"), now, 80), null);
  assert.ok(addedTimeCandidate(soccerAt(5100, "85'"), now, 80));
  assert.equal(addedTimeCandidate(nbaAt(4, 30, ["1", "1"]), now), null);

  assert.equal(overtimeCandidate(nbaAt(4, 30, ["100", "100"]), now), null);
  const ot = overtimeCandidate(nbaAt(5, 300, ["100", "100"]), now)!;
  assert.equal(ot.dedupeKey, "espn-ot:nba:21");
  assert.ok(ot.tags!.includes("overtime") && ot.question.startsWith("Overtime: will"));
  assert.equal(ot.closeTime - now, 3600);
  assert.equal(ot.resolution.kind === "espn" && ot.resolution.market, "overtime");
  const nflOt = parseCompetition(nfl, "22", { id: "22", status: { clock: 600, period: 5, type: { state: "in", completed: false } }, competitors: [team("a", "home", "20"), team("b", "away", "20")] })!;
  assert.ok(overtimeCandidate(nflOt, now)!.rules.some((r) => r.includes("A tie resolves NO")));

  assert.equal(candidateFor(nbaAt(5, 300, ["100", "100"]), now), null);
  assert.equal(candidateFor(soccerAt(5400, "90'+1'"), now), null);
  assert.ok(candidateFor(soccerAt(4200, "70'"), now)!.rules.some((r) => r.includes("Trading stops when regulation ends. Added time and overtime have their own market.")));

  const late = await lateCandidates([soccerAt(5100, "85'"), soccerAt(4200, "70'"), { ...nbaAt(5, 300, ["1", "1"]), key: "replay:nba:21:1" }], now);
  assert.deepEqual(late.map((c) => c.dedupeKey), ["espn-at:eng.1:20"]);
});

test("ESPN settles INVALID when played over 72h late or no result after 5 days", async () => {
  const { givenUp, playedTooLate } = await import("../sources/sports");
  const close = Date.parse("2026-12-20T20:00:00Z") / 1000;
  assert.equal(playedTooLate(close, "2026-12-20T20:00Z"), false);
  assert.equal(playedTooLate(close, "2026-12-23T19:00Z"), false);
  assert.equal(playedTooLate(close, "2026-12-23T21:00Z"), true);
  assert.equal(playedTooLate(close, undefined), false);
  assert.equal(givenUp(close + 5 * 86_400, close), false);
  assert.equal(givenUp(close + 5 * 86_400 + 1, close), true);
});
