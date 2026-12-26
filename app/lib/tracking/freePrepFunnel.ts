// Is /free-interview-prep converting? (owner, 2026-12-26: "enough tracking to know if this is
// converting"). Two halves, both without consent and without any id:
//
// - Sign-ups: the page's buttons are the "interview-prep" sign-in prompt (tracking/journey.ts), so the
//   admin's journey screen counts it seen, opened, signed up, signed in and paid, like every prompt.
// - What happens after: each step below is a cookieless count (count.ts) under
//   `/events/free-interview-prep/<step>`. A press of the page's button notes, in this browser only,
//   that the visit came from the page; the steps are counted only for such a browser, each one once.
//
// The funnel, in order: start/<placement> (a button pressed, signed in or out) → arrived (the prep
// screen opened from it) → track-added → session-started → report-viewed → limit-hit (a second
// session refused on Free) → upgrade-pressed (the report's Get Basic).

import { countEvent } from "./count";

const KEY = "rww:free-prep-funnel";
/** A press older than this did not lead to what follows it. */
const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export const FREE_PREP_PATH = "/free-interview-prep";
/** The query value the page's buttons add to /dashboard/prep, so "arrived" is only the page's. */
export const FREE_PREP_FROM = "free-interview-prep";
/** Where the page's buttons lead: the prep screen with the add-a-role dialog open. */
export const FREE_PREP_START = `/dashboard/prep?start=new&from=${FREE_PREP_FROM}`;

export type FreePrepStep = "arrived" | "track-added" | "session-started" | "report-viewed" | "limit-hit" | "upgrade-pressed";

type Mark = { at: number; done: FreePrepStep[] };

const read = (): Mark | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const mark = JSON.parse(raw) as Mark;
    if (typeof mark?.at !== "number" || !Array.isArray(mark.done) || Date.now() - mark.at > WINDOW_MS) return null;
    return mark;
  } catch {
    return null;
  }
};

/** A button on the page was pressed: counted, and the browser remembers where the visit began. */
export function freePrepStart(placement: string): void {
  countEvent(`free-interview-prep/start/${placement.replace(/[^a-z0-9-]/g, "").slice(0, 30) || "page"}`);
  try {
    // A second press keeps the steps already counted, so they stay once each.
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), done: read()?.done ?? [] } satisfies Mark));
  } catch {
    /* Storage can be off; the press is still counted. */
  }
}

/** One step after the page, counted once, and only for a browser that came from it. */
export function freePrepStep(step: FreePrepStep): void {
  if (typeof window === "undefined") return;
  const mark = read();
  if (!mark || mark.done.includes(step)) return;
  countEvent(`free-interview-prep/${step}`);
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...mark, done: [...mark.done, step] } satisfies Mark));
  } catch {
    /* Counted already; a repeat count is the worst case. */
  }
}

/** On /dashboard/prep: true when this load came from the page's button (`?start=new`). */
export function startsNewTrack(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("start") === "new";
  } catch {
    return false;
  }
}
