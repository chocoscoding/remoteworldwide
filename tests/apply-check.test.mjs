import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  APPLY_CHECK_KEY,
  ASK_AGAIN_MS,
  AWAY_MS,
  KEEP_MS,
  QUIET_MS,
  dueApplyCheck,
  markAsked,
  mayAskOn,
  noteAnswered,
  noteApply,
  noteClosed,
  readApplyChecks,
  settleApplyCheck,
} from "../app/lib/jobs/applyCheck.ts";

const T = Date.UTC(2026, 11, 30, 12);
const job = (id) => ({ jobId: id, title: `Role ${id}`, company: "Acme", url: `https://jobs.example/${id}` });
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => void store.set(k, String(v)),
  removeItem: (k) => void store.delete(k),
};
beforeEach(() => store.clear());

test("asks once they have been away long enough, and only the account that pressed", () => {
  noteApply(job("a"), "u1", T);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS - 1), null);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS)?.jobId, "a");
  assert.equal(dueApplyCheck("u2", T + AWAY_MS), null);
  noteApply(job("b"), null, T + 1);
  assert.equal(dueApplyCheck("u2", T + AWAY_MS + 1)?.jobId, "b", "pressed before the session was known");
});

test("asks a second time the next day, then never again", () => {
  noteApply(job("a"), "u1", T);
  markAsked("a", T + AWAY_MS);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS + ASK_AGAIN_MS - 1), null);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS + ASK_AGAIN_MS)?.jobId, "a");
  markAsked("a", T + AWAY_MS + ASK_AGAIN_MS);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS + 3 * ASK_AGAIN_MS), null);
});

test("an answered job is gone, and an old press is forgotten", () => {
  noteApply(job("a"), "u1", T);
  noteApply(job("b"), "u1", T + 1);
  settleApplyCheck("b", T + 2);
  assert.deepEqual(readApplyChecks(T + 2).map((e) => e.jobId), ["a"]);
  assert.equal(dueApplyCheck("u1", T + KEEP_MS), null);
});

test("pressing the same job again starts it over, without a second entry", () => {
  noteApply(job("a"), "u1", T);
  markAsked("a", T + AWAY_MS);
  noteApply(job("a"), "u1", T + 2 * AWAY_MS);
  assert.equal(readApplyChecks(T + 2 * AWAY_MS).length, 1);
  assert.equal(dueApplyCheck("u1", T + 3 * AWAY_MS)?.asked, 0);
});

test("keeps the last five presses", () => {
  for (let i = 0; i < 8; i++) noteApply(job(`j${i}`), "u1", T + i);
  assert.deepEqual(readApplyChecks(T + 9).map((e) => e.jobId), ["j7", "j6", "j5", "j4", "j3"]);
});

test("closed twice running is quiet for a week; an answer between them starts the count over", () => {
  noteApply(job("a"), "u1", T);
  noteClosed(T);
  noteAnswered();
  noteClosed(T);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS)?.jobId, "a");
  noteClosed(T);
  assert.equal(dueApplyCheck("u1", T + QUIET_MS - 1), null);
  assert.equal(dueApplyCheck("u1", T + QUIET_MS)?.jobId, "a");
});

test("whatever is in storage, nothing throws and nothing broken is asked", () => {
  for (const bad of ["not json", "{}", "null", '[1,null,{"jobId":"a"}]']) {
    store.set(APPLY_CHECK_KEY, bad);
    assert.deepEqual(readApplyChecks(T), [], bad);
  }
  const kept = globalThis.localStorage;
  globalThis.localStorage = { getItem() { throw new Error("off"); }, setItem() { throw new Error("off"); }, removeItem() { throw new Error("off"); } };
  noteApply(job("a"), "u1", T);
  noteClosed(T);
  assert.equal(dueApplyCheck("u1", T + AWAY_MS), null);
  globalThis.localStorage = kept;
});

test("never on the admin's screens, sign-in pages or inside a tool they are using", () => {
  for (const path of ["/heroshima/users", "/login", "/dashboard/apply", "/dashboard/apply/123", "/dashboard/coach", "/dashboard/prep/1", "/dashboard/resume", "/verify-email", "/extension-removed"]) assert.equal(mayAskOn(path), false, path);
  for (const path of ["/", "/jobs", "/jobs/a-job-0123456789", "/dashboard", "/dashboard/tracker", "/dashboard/apply-later"]) assert.equal(mayAskOn(path), true, path);
});
