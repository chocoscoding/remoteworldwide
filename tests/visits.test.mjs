import test from "node:test";
import assert from "node:assert/strict";
import { wholeVisits } from "../app/lib/tracking/visits.ts";

/** A backend holding rows at these minutes of the day, giving `size` at once, newest first. */
const backend = (minutes, size) => {
  const all = [...minutes].sort((a, b) => b - a).map((m) => ({ id: String(m), at: new Date(Date.UTC(2026, 11, 18, 0, m)).toISOString() }));
  return async (before) => {
    const left = before ? all.filter((e) => e.at < before) : all;
    return { items: left.slice(0, size), next: left.length > size ? left[size - 1].at : null };
  };
};
const ids = (page) => page.items.map((e) => Number(e.id));

test("a page never ends in the middle of a visit, and nothing is lost between pages", async () => {
  const read = backend([1, 2, 3, 200, 201, 202, 500], 5);
  const first = await wholeVisits(read, null);
  assert.deepEqual(ids(first), [500, 202, 201, 200]);
  const second = await wholeVisits(read, first.next);
  assert.deepEqual([ids(second), second.next], [[3, 2, 1], null]);
});

test("a visit longer than one read is read to its end", async () => {
  assert.deepEqual(ids(await wholeVisits(backend([1, 2, 3, 100, 101, 102, 103, 104], 2), null)), [104, 103, 102, 101, 100]);
});

test("a visit with no end in sight is still given after five reads", async () => {
  const page = await wholeVisits(backend(Array.from({ length: 40 }, (_, i) => i), 2), null);
  assert.equal(page.items.length, 10);
  assert.ok(page.next);
});
