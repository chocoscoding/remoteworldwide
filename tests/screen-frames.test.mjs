import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

// A frame one screen tall that scrolls or clips its own content must be `relative`. Without it, an
// `absolute` piece inside (every `sr-only` label is one) is placed against the window, isn't
// clipped, and a long list stretches the window: a blank strip under the page and a second
// scrollbar (owner, 2026-12-31, on the admin's playbooks).
const FRAME = /(?<![\w:-])h-(?:screen|dvh)(?![\w-])/;
const CUTS = /(?<![\w:-])overflow(?:-y)?-(?:hidden|auto|scroll)(?![\w-])/;
const HOLDS = /(?<![\w:-])(?:relative|absolute|fixed|sticky)(?![\w-])/;

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name)] : []));

test("every full-height frame holds its positioned content", () => {
  const frames = files("app").flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(/"([^"\n]*)"/g)].map((m) => m[1]).filter((c) => FRAME.test(c) && CUTS.test(c)).map((c) => ({ file, c })),
  );
  assert.ok(frames.length >= 5, "the frames were found");
  assert.deepEqual(frames.filter(({ c }) => !HOLDS.test(c)), []);
});
