// The /compare pages' data (app/lib/compare/rivals.ts): every rival answers every row, the copy
// keeps the site's rules (no em dashes, no credit amounts), and Remote Worldwide's own prices match
// the plan seeds in app/lib/pricing/catalogue.ts.
//
//   npm test        (node --test --experimental-strip-types tests/)

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import {
  FEATURES,
  HUB_FAQ,
  RIVALS,
  RWW_ABOUT,
  RWW_BEST_FOR,
  RWW_CELLS,
  RWW_PRICES,
  checkedLabel,
  compareFaq,
  comparePath,
  rivalBySlug,
} from "../app/lib/compare/rivals.ts";

/** Every string a visitor can read on the /compare pages. */
const copy = () => [
  RWW_ABOUT,
  RWW_BEST_FOR,
  ...Object.values(RWW_CELLS).map((cell) => cell.text),
  ...HUB_FAQ.flatMap((item) => [item.q, item.a]),
  ...RIVALS.flatMap((rival) => [
    rival.name,
    rival.about,
    rival.bestFor,
    rival.monthly,
    rival.metaDescription,
    ...Object.values(rival.cells).map((cell) => cell.text),
    ...rival.strengths,
    ...rival.pickRival,
    ...rival.pickUs,
    ...compareFaq(rival).flatMap((item) => [item.q, item.a]),
  ]),
];

it("has one page per rival, each answering every row", () => {
  const slugs = RIVALS.map((rival) => rival.slug);
  assert.deepEqual(slugs, ["jobscan", "teal", "huntr", "rezi"]);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const rival of RIVALS) {
    assert.equal(rivalBySlug(rival.slug), rival);
    assert.equal(comparePath(rival), `/compare/${rival.slug}`);
    for (const feature of FEATURES) {
      assert.ok(rival.cells[feature.key]?.text, `${rival.name}: no ${feature.key} cell`);
      assert.ok(RWW_CELLS[feature.key]?.text, `Remote Worldwide: no ${feature.key} cell`);
    }
    assert.ok(rival.strengths.length >= 3, `${rival.name}: say where they are strong`);
    assert.ok(rival.pickRival.length && rival.pickUs.length, `${rival.name}: who should pick which`);
  }
  assert.equal(rivalBySlug("nope"), undefined);
});

it("shows a real check date on every rival", () => {
  for (const rival of RIVALS) {
    assert.match(rival.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(rival.checkedOn)), rival.checkedOn);
  }
  assert.equal(checkedLabel("2026-12-09"), "9 December 2026");
});

it("keeps the copy free of em dashes and credit amounts", () => {
  for (const text of copy()) {
    assert.ok(!text.includes("—"), `em dash in: ${text}`);
    assert.ok(!/credit/i.test(text), `credits mentioned in: ${text}`);
  }
});

it("prices Remote Worldwide as the plan seeds do", () => {
  const catalogue = readFileSync(new URL("../app/lib/pricing/catalogue.ts", import.meta.url), "utf8");
  const fallback = catalogue.slice(catalogue.indexOf("export const FALLBACK_CATALOGUE"));
  for (const [key, price] of Object.entries(RWW_PRICES)) {
    const block = fallback.slice(fallback.indexOf(`key: "${key}"`));
    assert.equal(Number(/\bpriceCents:\s*(\d+)/.exec(block)?.[1]), price.month, `${key} monthly`);
    assert.equal(Number(/\bquarterlyPriceCents:\s*(\d+)/.exec(block)?.[1]), price.quarter, `${key} quarterly`);
  }
});
