import assert from "node:assert/strict";
import { test } from "node:test";
import { nextUnearnedMilestone } from "../app/lib/dashboard/streak.ts";

test("a fresh streak starts at Spark", () => {
  assert.equal(nextUnearnedMilestone(0, []).days, 3);
});

test("a reset keeps rewards earned during earlier runs", () => {
  assert.equal(nextUnearnedMilestone(0, [3]).days, 7);
  assert.equal(nextUnearnedMilestone(4, [14, 3, 7]).days, 30);
});

test("the next milestone skips completed days and handles the repeating ladder", () => {
  assert.equal(nextUnearnedMilestone(7, []).days, 14);
  assert.equal(nextUnearnedMilestone(100, [200, 300]).days, 400);
  assert.equal(nextUnearnedMilestone(0, [3, 7, 14, 30, 60, 100, 200]).days, 300);
});
