import assert from "node:assert/strict";
import test from "node:test";
import { CARD_W, LEFT, NOT_TRACKED, PAID, SIGNED_UP, STILL_HERE, layout, linkKey, mapData, routeOf } from "../app/lib/tracking/journeyMap.ts";

// 100 sign-ups, 70 of them with no known source; one of those paid, and one from Google.
const path = (channel, area, extension, outcome, count) => ({ channel, area, extension, outcome, count });
const data = {
  paths: [
    path("Not tracked", "Unknown", "never", "left", 60),
    path("Not tracked", "Unknown", "stopped", "here", 9),
    path("Not tracked", "Unknown", "using", "paid", 1),
    path("Google", "Job board", "never", "left", 12),
    path("Google", "Job board", "using", "paid", 1),
    path("Google", "Job board", "using", "here", 2),
    path("Google", "Home", "removed", "left", 5),
    path("Direct", "Home", "never", "here", 9),
    path("Direct", "Unknown", "never", "left", 1),
  ],
};
const sum = (nodes) => nodes.reduce((s, n) => s + n.count, 0);

test("leaves out only the people with no known source, and says how many", () => {
  const map = mapData(data, false);
  assert.deepEqual([map.total, map.hidden, map.hiddenPaid], [30, 70, 1]);
  assert.ok(!map.columns[0].nodes.some((n) => n.id === NOT_TRACKED));
  // Someone tracked whose first page we missed is still on it.
  assert.equal(map.columns[1].nodes.find((n) => n.id === "l:Unknown").count, 1);
  assert.equal(map.columns[4].nodes.find((n) => n.id === PAID).count, 1);
});

test("every column adds up to the sign-ups on the map", () => {
  for (const everyone of [false, true]) {
    const map = mapData(data, everyone);
    for (const column of map.columns) assert.equal(sum(column.nodes), map.total, `${column.key} ${everyone}`);
  }
  assert.equal(mapData(data, true).total, 100);
});

test("the extension and how it turned out keep one order", () => {
  const map = mapData(data, true);
  assert.deepEqual(map.columns[3].nodes.map((n) => n.id), ["x:Uses it", "x:Stopped", "x:Removed it", "x:Never"]);
  assert.deepEqual(map.columns[4].nodes.map((n) => n.id), [PAID, STILL_HERE, LEFT]);
});

test("bands stay inside their cards and cards don't overlap", () => {
  for (const everyone of [false, true]) {
    const { boxes, bands, height } = layout(mapData(data, everyone));
    const at = new Map(boxes.map((b) => [b.id, b]));
    for (const b of bands) {
      for (const [id, y] of [[b.from, b.y0], [b.to, b.y1]]) {
        const box = at.get(id);
        assert.ok(y >= box.y - 0.01 && y + b.w <= box.y + box.h + 0.01, `${b.key} at ${id}`);
      }
      assert.ok(b.x0 < b.x1);
    }
    for (const a of boxes) {
      assert.ok(a.y >= -0.01 && a.y + a.h <= height + 0.01 && a.x + CARD_W <= 100);
      for (const b of boxes) if (a !== b && a.x === b.x) assert.ok(a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
  }
});

test("a source's people are followed through the extension to where they are now", () => {
  const { nodes, links } = routeOf(mapData(data, false), "c:Google");
  assert.deepEqual([nodes.get("l:Job board"), nodes.get("l:Home"), nodes.get(SIGNED_UP), nodes.get("x:Uses it"), nodes.get(PAID), nodes.get(LEFT)], [15, 5, 20, 3, 1, 17]);
  assert.equal(nodes.has("c:Direct"), false);
  assert.equal(links.get(linkKey({ from: "l:Home", to: SIGNED_UP })), 5);
});

test("a card in the middle is followed both ways, with only its own people", () => {
  const { nodes } = routeOf(mapData(data, false), "x:Removed it");
  assert.deepEqual([...nodes].sort(), [["c:Google", 5], ["l:Home", 5], [LEFT, 5], [SIGNED_UP, 5], ["x:Removed it", 5]].sort());
  assert.equal(routeOf(mapData(data, false), "l:Home").nodes.get(STILL_HERE), 9);
});

test("no sign-ups is an empty map, not a broken one", () => {
  const map = mapData({ paths: [] }, false);
  assert.equal(map.total, 0);
  assert.ok(layout(map).boxes.every((b) => Number.isFinite(b.y) && Number.isFinite(b.h)));
});
