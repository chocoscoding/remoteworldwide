import assert from "node:assert/strict";
import test from "node:test";
import { CARD_W, NOT_PAID, NOT_TRACKED, PAID, SIGNED_UP, layout, linkKey, mapData, routeOf } from "../app/lib/tracking/journeyMap.ts";

// 100 sign-ups, 70 of them with no known source; one of those paid, and one from Google.
const data = {
  signups: 100,
  paid: 2,
  columns: [],
  channels: [
    { channel: "Google", signups: 20, paid: 1 },
    { channel: "Direct", signups: 10, paid: 0 },
    { channel: "Not tracked", signups: 70, paid: 1 },
  ],
  links: [
    { from: "c:Not tracked", to: "l:Unknown", count: 70 },
    { from: "c:Google", to: "l:Job board", count: 15 },
    { from: "c:Google", to: "l:Home", count: 5 },
    { from: "c:Direct", to: "l:Home", count: 9 },
    { from: "c:Direct", to: "l:Unknown", count: 1 },
    { from: "l:Unknown", to: "s:Signed up", count: 71 },
    { from: "s:Signed up", to: "p:Paid", count: 2 },
  ],
};
const sum = (nodes) => nodes.reduce((s, n) => s + n.count, 0);

test("leaves out only the people with no known source, and says how many", () => {
  const map = mapData(data, false);
  assert.deepEqual([map.total, map.hidden, map.hiddenPaid], [30, 70, 1]);
  assert.ok(!map.columns[0].nodes.some((n) => n.id === NOT_TRACKED));
  // Someone tracked whose first page we missed is still on it.
  assert.equal(map.columns[1].nodes.find((n) => n.id === "l:Unknown").count, 1);
  assert.equal(map.columns[3].nodes.find((n) => n.id === PAID).count, 1);
});

test("every column adds up to the sign-ups on the map", () => {
  for (const everyone of [false, true]) {
    const map = mapData(data, everyone);
    for (const column of map.columns) assert.equal(sum(column.nodes), map.total, `${column.key} ${everyone}`);
  }
  assert.equal(mapData(data, true).total, 100);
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

test("a source's route is followed to whether it paid", () => {
  const { nodes, links } = routeOf(mapData(data, false), "c:Google");
  assert.deepEqual([nodes.get("l:Job board"), nodes.get("l:Home"), nodes.get(SIGNED_UP), nodes.get(PAID), nodes.get(NOT_PAID)], [15, 5, 20, 1, 19]);
  assert.equal(nodes.has("c:Direct"), false);
  assert.equal(links.get(linkKey({ from: "l:Home", to: SIGNED_UP })), 5);
});

test("a first page never claims who paid, because that isn't counted", () => {
  const { nodes } = routeOf(mapData(data, false), "l:Home");
  assert.deepEqual([nodes.get("c:Google"), nodes.get("c:Direct"), nodes.get(SIGNED_UP)], [5, 9, 14]);
  assert.equal(nodes.has(PAID), false);
  assert.equal(nodes.has(NOT_PAID), false);
});

test("no sign-ups is an empty map, not a broken one", () => {
  const map = mapData({ signups: 0, paid: 0, columns: [], channels: [], links: [] }, false);
  assert.equal(map.total, 0);
  assert.ok(layout(map).boxes.every((b) => Number.isFinite(b.y) && Number.isFinite(b.h)));
});
