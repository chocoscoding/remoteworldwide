import type { JourneySummary } from "./journeyTypes";

// The journey map's shape, apart from its drawing (app/components/ADMIN/analytics/JourneyMap.tsx):
// who is on it, where every card and band sits, and which part of it one card's people went through.
// The backend counts each account's whole way together (`paths`: where from, first page, the
// extension, how it turned out), so any card's own people can be followed from end to end.

export type MapNode = { id: string; label: string; count: number; quiet: boolean };
export type MapLink = { from: string; to: string; count: number };
export type MapColumn = { key: string; label: string; nodes: MapNode[] };
/** The cards some accounts passed through, one per column in order, and how many did. */
export type MapPath = { nodes: string[]; count: number };
export type MapData = {
  total: number;
  /** Sign-ups left off because we don't know where they came from, and how many of them paid. */
  hidden: number;
  hiddenPaid: number;
  columns: MapColumn[];
  links: MapLink[];
  paths: MapPath[];
};

export const NOT_TRACKED = "c:Not tracked";
export const SIGNED_UP = "s:Signed up";
export const PAID = "p:Paid";
export const STILL_HERE = "p:Still here, not paid";
export const LEFT = "p:Left";

const EXTENSION: Record<NonNullable<JourneySummary["paths"]>[number]["extension"], string> = {
  using: "x:Uses it",
  stopped: "x:Stopped",
  removed: "x:Removed it",
  never: "x:Never",
};
const OUTCOME: Record<NonNullable<JourneySummary["paths"]>[number]["outcome"], string> = { paid: PAID, here: STILL_HERE, left: LEFT };

const QUIET = new Set([NOT_TRACKED, "l:Unknown", EXTENSION.never, STILL_HERE, LEFT]);
/** Columns whose cards keep one order; the others go by size, with what we don't know last. */
const ORDER: Record<string, string[]> = { x: Object.values(EXTENSION), p: Object.values(OUTCOME) };

const COLUMNS = [
  { key: "c", label: "Came from" },
  { key: "l", label: "First page" },
  { key: "s", label: "Account" },
  { key: "x", label: "Extension" },
  { key: "p", label: "Now" },
];

type Input = Pick<JourneySummary, "paths">;

export const linkKey = (l: { from: string; to: string }) => `${l.from}>${l.to}`;

/** How many went through each card, and along each band between two neighbouring cards. */
function tally(paths: MapPath[]): { nodes: Map<string, number>; links: Map<string, MapLink> } {
  const nodes = new Map<string, number>();
  const links = new Map<string, MapLink>();
  for (const { nodes: way, count } of paths) {
    way.forEach((id, i) => {
      nodes.set(id, (nodes.get(id) ?? 0) + count);
      if (!i) return;
      const link = { from: way[i - 1], to: id };
      links.set(linkKey(link), { ...link, count: (links.get(linkKey(link))?.count ?? 0) + count });
    });
  }
  return { nodes, links };
}

/** `everyone` false leaves out the sign-ups with no known source, which would otherwise flatten every real route. */
export function mapData(data: Input, everyone: boolean): MapData {
  const all: MapPath[] = (data.paths ?? []).map((p) => ({ nodes: [`c:${p.channel}`, `l:${p.area}`, SIGNED_UP, EXTENSION[p.extension], OUTCOME[p.outcome]], count: p.count }));
  const paths = everyone ? all : all.filter((p) => p.nodes[0] !== NOT_TRACKED);
  const left = everyone ? [] : all.filter((p) => p.nodes[0] === NOT_TRACKED);
  const sum = (list: MapPath[]) => list.reduce((n, p) => n + p.count, 0);
  const { nodes, links } = tally(paths);
  return {
    total: sum(paths),
    hidden: sum(left),
    hiddenPaid: sum(left.filter((p) => p.nodes.includes(PAID))),
    columns: COLUMNS.map((column) => ({
      ...column,
      nodes: [...nodes]
        .filter(([id]) => id.startsWith(`${column.key}:`))
        .map(([id, count]) => ({ id, label: id.slice(2), count, quiet: QUIET.has(id) }))
        .sort((a, b) =>
          ORDER[column.key]
            ? ORDER[column.key].indexOf(a.id) - ORDER[column.key].indexOf(b.id)
            : Number(a.quiet) - Number(b.quiet) || b.count - a.count || a.label.localeCompare(b.label),
        ),
    })),
    links: [...links.values()],
    paths,
  };
}

/* ---------------------------------------------------------------------------------- layout */

/** Card edges across the map, in hundredths of its width. */
export const CARD_X = [0, 21.25, 42.5, 63.75, 85] as const;
export const CARD_W = 15;
const CARD_MIN = 60;
const GAP = 12;
/** Clear of the card's rounded corners, above and below its bands. */
const CORNER = 20;
/** How tall everyone together is: a band's thickness is its share of this. */
const FLOW = 220;

export type Box = MapNode & { x: number; y: number; h: number };
export type Band = MapLink & { key: string; x0: number; x1: number; y0: number; y1: number; w: number };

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
  const starts = new Map([...map.links].sort((a, b) => y(a.to) - y(b.to)).map((l) => [linkKey(l), place("from", l.from, l.count * scale)]));
  const ends = new Map([...map.links].sort((a, b) => y(a.from) - y(b.from)).map((l) => [linkKey(l), place("to", l.to, l.count * scale)]));
  const bands = map.links.map((l) => ({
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

/** How many of one card's people went through each other card and band. A card that isn't in it had none of them. */
export function routeOf(map: MapData, id: string): { nodes: Map<string, number>; links: Map<string, number> } {
  const { nodes, links } = tally(map.paths.filter((p) => p.nodes.includes(id)));
  return { nodes, links: new Map([...links].map(([key, l]) => [key, l.count])) };
}
