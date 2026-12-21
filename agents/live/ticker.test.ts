import { test } from "node:test";
import { strict as assert } from "node:assert";
import { LEAGUES, parseCompetition } from "./feed";
import { shouldHalt } from "./ticker";

const epl = LEAGUES.find((l) => l.league === "eng.1")!;
const team = (id: string, ha: "home" | "away") => ({ id, homeAway: ha, score: "1", team: { id, displayName: `T${id}` } });
const at = (state: "in" | "post", clock: number, display: string) =>
  parseCompetition(epl, "1", { id: "1", status: { clock, displayClock: display, period: 2, type: { state, completed: state === "post" } }, competitors: [team("a", "home"), team("b", "away")] })!;

test("main market halts when regulation ends, late markets only at the final whistle", () => {
  assert.equal(shouldHalt({ regulationHalt: true }, at("in", 5000, "83'")), false);
  assert.equal(shouldHalt({ regulationHalt: true }, at("in", 5400, "90'+1'")), true);
  // Markets opened under the old rules run to the final whistle.
  assert.equal(shouldHalt({}, at("in", 5400, "90'+1'")), false);
  assert.equal(shouldHalt({ market: "added-time" }, at("in", 5400, "90'+1'")), false);
  assert.equal(shouldHalt({ market: "overtime" }, at("in", 5400, "90'+1'")), false);
  assert.equal(shouldHalt({ market: "added-time" }, at("post", 5400, "FT")), true);
});
