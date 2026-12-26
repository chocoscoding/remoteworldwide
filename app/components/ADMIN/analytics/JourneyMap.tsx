import type { FC } from "react";
import type { JourneySummary } from "@/app/lib/tracking/journeyTypes";

// The journey map (owner, 2026-12-26: "it sort of draws nodes of how the person got to our platform,
// if the person paid"). Four columns, every one summing to the accounts made in the range: where they
// came from, the first page they opened, the account, and whether they have paid. A node's height is
// its share; a band between two nodes is the people who went that way. Plain SVG drawn on the server,
// with a title on every node and band for the numbers.

const W = 1000;
const NODE_W = 14;
const GAP = 10;
const X = [0, 300, 600, 830];

const n = (value: number) => value.toLocaleString("en-GB");
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "0%");

type Box = { id: string; label: string; count: number; x: number; y: number; h: number };

const JourneyMap: FC<{ data: Pick<JourneySummary, "columns" | "links" | "signups"> }> = ({ data }) => {
  const total = data.signups;
  if (!total) return <p className="text-sm text-gray-500">No accounts were made in this range.</p>;
  const most = Math.max(...data.columns.map((c) => c.nodes.length), 1);
  const H = Math.max(320, most * 34);
  // One scale for every column, so a band keeps its width from end to end.
  const k = Math.min(...data.columns.map((c) => (H - GAP * Math.max(0, c.nodes.length - 1)) / total));

  const boxes = new Map<string, Box>();
  data.columns.forEach((column, ci) => {
    const used = column.nodes.reduce((sum, node) => sum + Math.max(2, node.count * k), 0) + GAP * Math.max(0, column.nodes.length - 1);
    let y = (H - used) / 2;
    for (const node of column.nodes) {
      const h = Math.max(2, node.count * k);
      boxes.set(node.id, { ...node, x: X[ci] ?? 0, y, h });
      y += h + GAP;
    }
  });

  // Stack each node's bands in the order of the nodes at their other end, so they never cross inside a node.
  const order = (id: string) => {
    const box = boxes.get(id);
    return box ? box.y : 0;
  };
  const outAt = new Map<string, number>();
  const inAt = new Map<string, number>();
  const bands = [...data.links]
    .filter((l) => boxes.has(l.from) && boxes.has(l.to) && l.count > 0)
    .sort((a, b) => order(a.from) - order(b.from) || order(a.to) - order(b.to))
    .map((l) => {
      const from = boxes.get(l.from)!;
      const to = boxes.get(l.to)!;
      const w = l.count * k;
      const y0 = from.y + (outAt.get(l.from) ?? 0);
      outAt.set(l.from, (outAt.get(l.from) ?? 0) + w);
      return { ...l, from, to, w, y0 };
    })
    .sort((a, b) => order(a.to.id) - order(b.to.id) || order(a.from.id) - order(b.from.id))
    .map((band) => {
      const y1 = band.to.y + (inAt.get(band.to.id) ?? 0);
      inAt.set(band.to.id, (inAt.get(band.to.id) ?? 0) + band.w);
      return { ...band, y1 };
    });

  const paidId = "p:Paid";
  return (
    <div className="overflow-x-auto">
      <svg aria-label="How people reached us and whether they paid" className="min-w-[760px]" role="img" viewBox={`0 -28 ${W} ${H + 36}`} width="100%">
        {data.columns.map((column, ci) => (
          <text className="fill-gray-500 text-[11px] font-semibold uppercase tracking-wide" key={column.key} x={X[ci]} y={-12}>
            {column.label}
          </text>
        ))}
        <g>
          {bands.map((b) => {
            const x0 = b.from.x + NODE_W;
            const x1 = b.to.x;
            const mid = (x0 + x1) / 2;
            const d = `M${x0},${b.y0} C${mid},${b.y0} ${mid},${b.y1} ${x1},${b.y1} L${x1},${b.y1 + b.w} C${mid},${b.y1 + b.w} ${mid},${b.y0 + b.w} ${x0},${b.y0 + b.w} Z`;
            const paid = b.to.id === paidId;
            return (
              <path className="transition-opacity hover:opacity-90" d={d} fill={paid ? "#c9d94a" : "#222325"} key={`${b.from.id}>${b.to.id}`} opacity={paid ? 0.75 : 0.12}>
                <title>{`${b.from.label} → ${b.to.label}: ${n(b.count)} (${pct(b.count, b.from.count)} of ${b.from.label})`}</title>
              </path>
            );
          })}
        </g>
        {[...boxes.values()].map((box) => {
          const paid = box.id === paidId;
          const last = box.x === X[3];
          return (
            <g key={box.id}>
              <rect fill={paid ? "#e1f073" : "#222325"} height={box.h} stroke="#000" strokeWidth={paid ? 1.5 : 0} width={NODE_W} x={box.x} y={box.y}>
                <title>{`${box.label}: ${n(box.count)} (${pct(box.count, total)} of sign-ups)`}</title>
              </rect>
              <text className="fill-[#222325] text-[12px]" dominantBaseline="middle" x={box.x + NODE_W + 6} y={box.y + box.h / 2}>
                <tspan className="font-semibold">{box.label.length > 22 && !last ? `${box.label.slice(0, 21)}…` : box.label}</tspan>
                <tspan className="fill-gray-500" dx={6}>
                  {n(box.count)}
                  {box.x === X[0] || last ? ` · ${pct(box.count, total)}` : ""}
                </tspan>
              </text>
            </g>
          );
        })}
      </svg>
      <p className="sr-only">
        {data.columns.map((c) => `${c.label}: ${c.nodes.map((node) => `${node.label} ${node.count}`).join(", ")}.`).join(" ")}
      </p>
    </div>
  );
};

export default JourneyMap;
