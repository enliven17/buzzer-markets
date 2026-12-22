import assert from "node:assert/strict";
import { test } from "node:test";

import { openArgsError } from "./leverage";

test("openArgsError rejects leverage below 1 and non-finite margin", () => {
  assert.equal(openArgsError(10, 1), null);
  assert.equal(openArgsError(10, 3.5), null);
  assert.match(openArgsError(10, 0.5)!, /leverage/);
  assert.match(openArgsError(10, NaN)!, /leverage/);
  assert.match(openArgsError(NaN, 2)!, /margin/);
  assert.match(openArgsError(Infinity, 2)!, /margin/);
  assert.match(openArgsError(0, 2)!, /margin/);
});
