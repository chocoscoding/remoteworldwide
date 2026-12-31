import type { JourneySummary } from "./journeyTypes";

// The journey map's shape, apart from its drawing (app/components/ADMIN/analytics/JourneyMap.tsx):
// who is on it, where every card and band sits, and which part of it one card's people went through.
// Every number is one the backend counted. Nothing is split by a guess: what a first page's people
// went on to pay isn't known from the summary, so the map doesn't say.

export type MapNode = { id: string; label: string; count: number; quiet: boolean };
export type MapLink = { from: string; to: string; count: number };
export type MapColumn = { key: string; label: string; nodes: MapNode[] };
export type MapData = {
  total: number;
  /** Sign-ups left off because we don't know where they came from, and how many of them paid. */
  hidden: number;
  hiddenPaid: number;
  columns: MapColumn[];
  links: MapLink[];
  paidByChannel: Record<string, number>;
};

export const NOT_TRACKED = "c:Not tracked";
export const SIGNED_UP = "s:Signed up";
export const PAID = "p:Paid";
export const NOT_PAID = "p:Not paid yet";

type Input = Pick<JourneySummary, "columns" | "links" | "channels" | "signups" | "paid">;

/** `everyone` false leaves out the sign-ups with no known source, which would otherwise flatten every real route. */
export function mapData(data: Input, everyone: boolean): MapData {
  const untracked = data.channels.find((c) => `c:${c.channel}` === NOT_TRACKED);
  const hidden = everyone ? 0 : (untracked?.signups ?? 0);
  const hiddenPaid = everyone ? 0 : (untracked?.paid ?? 0);
  const total = data.signups - hidden;
  const paid = data.paid - hiddenPaid;

  const arrivals = data.links.filter((l) => l.from.startsWith("c:") && l.count > 0 && (everyone || l.from !== NOT_TRACKED));
  const count = (side: "from" | "to") => {
    const sums = new Map<string, number>();
    for (const l of arrivals) sums.set(l[side], (sums.get(l[side]) ?? 0) + l.count);
    return [...sums]
      .map(([id, n]) => ({ id, label: id.slice(2), count: n, quiet: id === NOT_TRACKED || id === "l:Unknown" }))
      .sort((a, b) => Number(a.quiet) - Number(b.quiet) || b.count - a.count || a.label.localeCompare(b.label));
  };
  const pages = count("to");

  return {
    total,
    hidden,
    hiddenPaid,
    columns: [
      { key: "c", label: "Came from", nodes: count("from") },
      { key: "l", label: "First page", nodes: pages },
      { key: "s", label: "Account", nodes: [{ id: SIGNED_UP, label: "Signed up", count: total, quiet: false }] },
      {
        key: "p",
        label: "Paid",
        nodes: [
          { id: PAID, label: "Paid", count: paid, quiet: false },
          { id: NOT_PAID, label: "Not paid yet", count: total - paid, quiet: true },
        ],
      },
    ],
    links: [
      ...arrivals,
      ...pages.map((page) => ({ from: page.id, to: SIGNED_UP, count: page.count })),
      ...[
        { from: SIGNED_UP, to: PAID, count: paid },
        { from: SIGNED_UP, to: NOT_PAID, count: total - paid },
      ].filter((l) => l.count > 0),
    ],
    paidByChannel: Object.fromEntries(data.channels.map((c) => [`c:${c.channel}`, c.paid])),
  };
}

/* ---------------------------------------------------------------------------------- layout */

/** Card edges across the map, in hundredths of its width. */
export const CARD_X = [0, 28, 56, 83] as const;
export const CARD_W = 17;
const CARD_MIN = 60;
const GAP = 12;
/** Clear of the card's rounded corners, above and below its bands. */
const CORNER = 20;
/** How tall everyone together is: a band's thickness is its share of this. */
const FLOW = 220;

export type Box = MapNode & { x: number; y: number; h: number };
export type Band = MapLink & { key: string; x0: number; x1: number; y0: number; y1: number; w: number };

export const linkKey = (l: { from: string; to: string }) => `${l.from}>${l.to}`;

/** Cards are at least tall enough to read; bands keep one scale from end to end and sit centred on their cards. */
export function layout(map: MapData): { height: number; boxes: Box[]; bands: Band[]; scale: number } {
  const scale = map.total ? FLOW / map.total : 0;
  const heightOf = (node: MapNode) => Math.max(CARD_MIN, node.count * scale + CORNER);
  const tall = map.columns.map((c) => c.nodes.reduce((sum, node) => sum + heightOf(node), 0) + GAP * Math.max(0, c.nodes.length - 1));
  const height = Math.max(...tall, FLOW);

  const at = new Map<string, Box>();
  map.columns.forEach((column, i) => {
    let y = (height - tall[i]) / 2;
    for (const node of column.nodes) {
      const h = heightOf(node);
      at.set(node.id, { ...node, x: CARD_X[i], y, h });
      y += h + GAP;
    }
  });

  // Stacked in the order of the cards at the other end, so bands don't cross inside a card.
  const used = { from: new Map<string, number>(), to: new Map<string, number>() };
  const place = (side: "from" | "to", id: string, w: number) => {
    const box = at.get(id)!;
    const taken = used[side].get(id) ?? 0;
    used[side].set(id, taken + w);
    return box.y + (box.h - box.count * scale) / 2 + taken;
  };
  const y = (id: string) => at.get(id)!.y;
  const links = map.links.filter((l) => at.has(l.from) && at.has(l.to));
  const starts = new Map([...links].sort((a, b) => y(a.to) - y(b.to)).map((l) => [linkKey(l), place("from", l.from, l.count * scale)]));
  const ends = new Map([...links].sort((a, b) => y(a.from) - y(b.from)).map((l) => [linkKey(l), place("to", l.to, l.count * scale)]));
  const bands = links.map((l) => ({
    ...l,
    key: linkKey(l),
    x0: at.get(l.from)!.x + CARD_W,
    x1: at.get(l.to)!.x,
    y0: starts.get(linkKey(l))!,
    y1: ends.get(linkKey(l))!,
    w: l.count * scale,
  }));
  return { height, boxes: [...at.values()], bands, scale };
}

/** How many of one card's people went through each other card and band. A card that isn't in it is either empty for them or not known. */
export function routeOf(map: MapData, id: string): { nodes: Map<string, number>; links: Map<string, number> } {
  const nodes = new Map<string, number>();
  const links = new Map<string, number>();
  const node = (key: string, count: number) => void (count > 0 && nodes.set(key, (nodes.get(key) ?? 0) + count));
  const link = (from: string, to: string, count: number) => void (count > 0 && links.set(linkKey({ from, to }), count));
  const own = map.columns.flatMap((c) => c.nodes).find((n) => n.id === id);
  if (!own) return { nodes, links };
  nodes.set(id, own.count);

  if (id.startsWith("c:")) {
    for (const l of map.links.filter((l) => l.from === id)) {
      link(id, l.to, l.count);
      node(l.to, l.count);
      link(l.to, SIGNED_UP, l.count);
    }
    const paid = map.paidByChannel[id] ?? 0;
    node(SIGNED_UP, own.count);
    link(SIGNED_UP, PAID, paid);
    node(PAID, paid);
    link(SIGNED_UP, NOT_PAID, own.count - paid);
    node(NOT_PAID, own.count - paid);
  } else if (id.startsWith("l:")) {
    for (const l of map.links.filter((l) => l.to === id)) {
      link(l.from, id, l.count);
      node(l.from, l.count);
    }
    link(id, SIGNED_UP, own.count);
    node(SIGNED_UP, own.count);
  } else if (id === SIGNED_UP) {
    for (const l of map.links) link(l.from, l.to, l.count);
    for (const n of map.columns.flatMap((c) => c.nodes)) nodes.set(n.id, n.count);
  } else {
    link(SIGNED_UP, id, own.count);
    node(SIGNED_UP, own.count);
    for (const c of map.columns[0].nodes) {
      const paid = map.paidByChannel[c.id] ?? 0;
      node(c.id, id === PAID ? paid : c.count - paid);
    }
  }
  return { nodes, links };
}
