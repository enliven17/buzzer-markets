import assert from "node:assert/strict";
import { test } from "node:test";

import { kickoffPayload, kickoffTargets, subscriptionError } from "./push";

test("kickoffPayload builds title, body and url", () => {
  assert.deepEqual(kickoffPayload({ id: "m1", away: "ARS", home: "CHE", priceYes: 0.624 }), { title: "ARS at CHE is live", body: "Yes 62¢. Trade every play.", url: "/market/m1" });
  assert.equal(kickoffPayload({ id: "m", away: "A", home: "B", priceYes: 0.001 }).body, "Yes 1¢. Trade every play.");
});

test("kickoffTargets picks followed live markets not yet notified", () => {
  const subs = [
    { id: "s1", marketIds: ["a", "b"], notified: ["a"] },
    { id: "s2", marketIds: ["a", "c"] },
    { id: "s3", marketIds: ["c"] },
  ];
  assert.deepEqual(kickoffTargets(subs, new Set(["a", "b"])), [
    { subId: "s1", marketId: "b" },
    { subId: "s2", marketId: "a" },
  ]);
  assert.deepEqual(kickoffTargets(subs, new Set()), []);
});

test("subscriptionError accepts real push services only", () => {
  const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
  assert.equal(subscriptionError({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys }), null);
  assert.equal(subscriptionError({ endpoint: "https://wns2-par02p.notify.windows.com/w/?token=x", keys }), null);
  assert.equal(subscriptionError({ endpoint: "http://fcm.googleapis.com/x", keys }), "endpoint must be https");
  assert.equal(subscriptionError({ endpoint: "https://169.254.169.254/x", keys }), "unknown push service");
  assert.equal(subscriptionError({ endpoint: "https://fcm.googleapis.com/x", keys: { ...keys, auth: "short" } }), "bad auth");
});
