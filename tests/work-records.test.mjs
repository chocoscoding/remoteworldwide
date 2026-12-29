import assert from "node:assert/strict";
import { test } from "node:test";
import { itemAsTyped, withWork, workChoices } from "../app/lib/work/records.ts";
import { projectLines } from "../app/lib/resume/project-lines.ts";

test("pull requests come first, files come off the commit, and repeats are dropped", () => {
  const rows = workChoices({
    repo: "ada/shop",
    pullRequests: [{ title: "Refund flow", about: "Lets staff refund" }],
    commitsByMonth: { "2023-03": ["Old work"], "2023-04": ["refund flow (#12)", "fix [src/tax.ts, src/cart.ts]", "x"] },
  });
  assert.deepEqual(rows.map((r) => r.did), ["Refund flow", "fix", "Old work"]);
  assert.equal(rows[1].seen, "src/tax.ts, src/cart.ts");
});
test("a number the person types is listed as told; one they left alone is not", () => {
  const before = { did: "Rebuilt the sync", result: "Takes 5 minutes", figures: [] };
  assert.deepEqual(itemAsTyped(before, { ...before }).figures, []);
  assert.deepEqual(itemAsTyped(before, { ...before, result: "Down from 40 minutes to 5 minutes, 30% fewer calls" }).figures.map((f) => [f.value, f.basis]), [["40 minutes", "told"], ["5 minutes", "told"], ["30%", "told"]]);
  assert.deepEqual(itemAsTyped(undefined, { did: "Stored labels in S3" }).figures, []);
});
test("the same work replaces itself", () => {
  assert.deepEqual(withWork([{ id: "a", v: 1 }, { id: "b", v: 1 }], { id: "b", v: 2 }), [{ id: "a", v: 1 }, { id: "b", v: 2 }]);
  assert.equal(withWork([{ id: "a" }], { id: "c" })[0].id, "c");
});
test("a project's lines are its bullets, and one line is still a paragraph", () => {
  assert.deepEqual(projectLines("• One\r\n\n- Two\n2019-2020 rebuild"), ["One", "Two", "2019-2020 rebuild"]);
  assert.deepEqual(projectLines("Just this"), ["Just this"]);
});
