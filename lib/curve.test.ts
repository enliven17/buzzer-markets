import assert from "node:assert/strict";
import { test } from "node:test";

import { smoothPath } from "./curve";

test("smoothPath starts and ends on the data and stays inside its range", () => {
  const xy = [[0, 10], [10, 10], [20, 90], [30, 90], [40, 50]] as const;
  const d = smoothPath(xy);
  assert.ok(d.startsWith("M0.0 10.0"));
  assert.ok(d.endsWith("40.0 50.0"));
  const ys = [...d.matchAll(/(-?\d+\.\d) (-?\d+\.\d)/g)].map((m) => Number(m[2]));
  assert.ok(Math.min(...ys) >= 10 && Math.max(...ys) <= 90, "monotone control points never overshoot");
});

test("smoothPath falls back to lines for two points", () => {
  assert.equal(smoothPath([[0, 0], [5, 5]]), "M0.0 0.0L5.0 5.0");
});
