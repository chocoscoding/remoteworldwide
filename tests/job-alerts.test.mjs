import assert from "node:assert/strict";
import test from "node:test";
import { looksLikeEmail, staysAway, withViewed } from "../app/lib/jobs/jobAlerts.ts";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 29);

test("the slide-in stays away for good once joined, and for 30 days once closed", () => {
  assert.equal(staysAway(null, now), false);
  assert.equal(staysAway("joined", now), true);
  assert.equal(staysAway(`dismissed:${now - 29 * DAY}`, now), true);
  assert.equal(staysAway(`dismissed:${now - 31 * DAY}`, now), false);
  assert.equal(staysAway("dismissed:", now), false);
  assert.equal(staysAway("dismissed:soon", now), false);
});

test("counts different jobs, not the same one twice, whatever was stored", () => {
  assert.deepEqual(withViewed(null, "a"), ["a"]);
  assert.deepEqual(withViewed('["a"]', "a"), ["a"]);
  assert.deepEqual(withViewed('["a"]', "b"), ["a", "b"]);
  assert.deepEqual(withViewed("not json", "a"), ["a"]);
  assert.deepEqual(withViewed('{"a":1}', "a"), ["a"]);
  assert.equal(withViewed(JSON.stringify(Array.from({ length: 40 }, (_, i) => `j${i}`)), "z").length, 20);
});

test("an address needs a name, an @ and a dotted host", () => {
  assert.equal(looksLikeEmail(" a@b.co "), true);
  for (const bad of ["", "a", "a@b", "a b@c.co", "@b.co"]) assert.equal(looksLikeEmail(bad), false, bad);
});
