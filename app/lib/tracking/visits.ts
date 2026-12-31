import type { EventPage, TrackEventView } from "./types";

/** Visits are told apart by a gap this long between two rows. */
const GAP_MS = 30 * 60 * 1000;

/** Rows, newest first, as visits: runs with no long gap between them. */
export function visitsOf(events: TrackEventView[]): TrackEventView[][] {
  const visits: TrackEventView[][] = [];
  for (const event of events) {
    const visit = visits[visits.length - 1];
    if (visit && Date.parse(visit[visit.length - 1].at) - Date.parse(event.at) <= GAP_MS) visit.push(event);
    else visits.push([event]);
  }
  return visits;
}

/** Enough for a thousand rows in one sitting; the rest of a longer one joins it with the next page. */
const MAX_READS = 5;

/**
 * A page of rows that ends where a visit ends, so no box counts half a visit: a visit the page
 * cuts is left for the next page, or read to its end when it is the only one here.
 */
export async function wholeVisits(read: (before: string | null) => Promise<EventPage>, before: string | null): Promise<EventPage> {
  let page = await read(before);
  for (let reads = 1; page.next; reads += 1) {
    const visits = visitsOf(page.items);
    if (visits.length > 1) {
      const items = visits.slice(0, -1).flat();
      return { items, next: items[items.length - 1].at };
    }
    if (reads >= MAX_READS) return page;
    const more = await read(page.next);
    page = { items: [...page.items, ...more.items], next: more.next };
  }
  return page;
}
