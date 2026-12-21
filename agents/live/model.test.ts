import { test } from "node:test";
import { strict as assert } from "node:assert";
import { cdf, fairProbability, invCdf, targetZ } from "./model";

test("invCdf inverts cdf", () => {
  for (const p of [0.01, 0.2, 0.5, 0.77, 0.99]) assert.ok(Math.abs(cdf(invCdf(p)) - p) < 1e-6);
});

test("points sports: lead and time move the price the right way", () => {
  const base = { sport: "basketball" as const, home: 50, away: 50, remaining: 0.5 };
  assert.ok(Math.abs(fairProbability(base) - 0.5) < 1e-6);
  const up = fairProbability({ ...base, home: 60 });
  const upLate = fairProbability({ ...base, home: 60, remaining: 0.05 });
  assert.ok(up > 0.7 && upLate > up);
  assert.ok(fairProbability({ ...base, home: 60, remaining: 0 }) >= 0.99);
  // feed probability dominates the blend
  assert.ok(fairProbability({ ...base, feedHomeWin: 0.9 }) > 0.75);
});

test("soccer: draw counts as NO, goals and red cards matter", () => {
  const kick = fairProbability({ sport: "soccer", home: 0, away: 0, remaining: 1 });
  assert.ok(kick > 0.3 && kick < 0.5);
  const lead = fairProbability({ sport: "soccer", home: 1, away: 0, remaining: 0.3 });
  assert.ok(lead > 0.7);
  assert.ok(fairProbability({ sport: "soccer", home: 1, away: 0, remaining: 0.3, redHome: 1 }) < lead);
  assert.ok(fairProbability({ sport: "soccer", home: 0, away: 0, remaining: 0 }) <= 0.01);
});

test("tennis: set lead and game lead raise the price", () => {
  const even = fairProbability({ sport: "tennis", home: 0, away: 0, remaining: 1 });
  const set = fairProbability({ sport: "tennis", home: 1, away: 0, remaining: 1 });
  const games = fairProbability({ sport: "tennis", home: 1, away: 0, remaining: 1, gamesHome: 5, gamesAway: 2 });
  assert.ok(Math.abs(even - 0.5) < 0.02 && set > 0.65 && games > set);
});

test("targetZ blends with the market and stays in range", () => {
  assert.ok(Math.abs(cdf(targetZ(0.8, 0.5)) - 0.71) < 1e-3);
  assert.ok(Math.abs(targetZ(0.995, 0.995)) <= 4);
});

test("added-time price: 1 - exp(-lambda * m), m shrinking through added time", async () => {
  const { addedTimeProbability } = await import("./model");
  const s = { sport: "soccer" as const, home: 1, away: 0, remaining: 0.2 };
  assert.ok(Math.abs(addedTimeProbability(s) - (1 - Math.exp((-2.8 / 95) * 5))) < 1e-9);
  assert.ok(Math.abs(addedTimeProbability({ ...s, addedLeft: 2 }) - (1 - Math.exp((-2.8 / 95) * 2))) < 1e-9);
  assert.ok(addedTimeProbability({ ...s, addedLeft: 0.5 }) < addedTimeProbability({ ...s, addedLeft: 2 }));
  assert.ok(addedTimeProbability(s, "ger.1") > addedTimeProbability(s, "ita.1"));
  assert.equal(addedTimeProbability({ ...s, lateGoal: true }), 0.995);
  assert.equal(addedTimeProbability({ ...s, addedLeft: 0 }), 0.005);
});
