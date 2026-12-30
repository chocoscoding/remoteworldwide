// "Did you apply?" (owner, 2026-12-30). Most people who stop using the site stop as they leave it to
// apply, and nothing told us whether they did. So a press that opens a job's own application page is
// noted here, in this browser only, and the question is asked when the person is back: on the tab they
// left, or on their next visit (components/main/job/ApplyCheck.tsx).
//
// Signed-in people only, since "Yes" puts the job in their tracker. Each press is asked about at most
// twice: on coming back, and once more the next day if that was closed or answered "Not yet". Someone
// who closes it twice running is left alone for a week.

export const APPLY_CHECK_KEY = "rww:apply-check";
const QUIET_KEY = "rww:apply-check-quiet";

/** Back sooner than this and they only glanced at the form, or the tab never opened. */
export const AWAY_MS = 20_000;
/** Before asking the second time. */
export const ASK_AGAIN_MS = 20 * 60 * 60_000;
export const MAX_ASKS = 2;
/** After this long nobody remembers one job among many. */
export const KEEP_MS = 14 * 24 * 60 * 60_000;
const KEEP_JOBS = 5;
/** Closed this many times running without an answer: quiet for a week. */
export const QUIET_AFTER = 2;
export const QUIET_MS = 7 * 24 * 60 * 60_000;

export interface ApplyCheckJob {
  jobId: string;
  title: string;
  company: string;
  url: string;
}
export interface ApplyCheckEntry extends ApplyCheckJob {
  /** The account that pressed Apply; null when the session was still loading. */
  user: string | null;
  at: number;
  asked: number;
  askedAt: number | null;
}

/** What is recorded, named as the backend counts it (remoteworldwidebackend src/types/applyCheck.ts). */
export const APPLY_CHECK_EVENT = "Did you apply?";
export type ApplyCheckAnswer = "asked" | "yes" | "not-yet" | "not-for-me" | "closed" | "reason";
export const NOT_FOR_ME_REASONS = [
  ["location", "Location"],
  ["pay", "Pay"],
  ["skills", "Skills"],
  ["job-closed", "Job was closed"],
  ["other", "Something else"],
] as const;
export type NotForMeReason = (typeof NOT_FOR_ME_REASONS)[number][0];

const isEntry = (value: unknown): value is ApplyCheckEntry => {
  const v = value as Partial<ApplyCheckEntry> | null;
  return (
    !!v &&
    typeof v === "object" &&
    [v.jobId, v.title, v.company, v.url].every((field) => typeof field === "string") &&
    (v.user === null || typeof v.user === "string") &&
    typeof v.at === "number" &&
    typeof v.asked === "number" &&
    (v.askedAt === null || typeof v.askedAt === "number")
  );
};

/** The presses still worth asking about, newest first. */
export function readApplyChecks(now = Date.now()): ApplyCheckEntry[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(APPLY_CHECK_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter(isEntry).filter((e) => now - e.at < KEEP_MS && e.asked < MAX_ASKS);
  } catch {
    return [];
  }
}

function write(entries: ApplyCheckEntry[]): void {
  try {
    if (entries.length) localStorage.setItem(APPLY_CHECK_KEY, JSON.stringify(entries.slice(0, KEEP_JOBS)));
    else localStorage.removeItem(APPLY_CHECK_KEY);
  } catch {
    /* Storage can be disabled: then nothing is asked. */
  }
}

/** The application page was opened. Pressing the same job again starts its two askings over. */
export function noteApply(job: ApplyCheckJob, user: string | null, now = Date.now()): void {
  const { jobId, title, company, url } = job;
  write([{ jobId, title, company, url, user, at: now, asked: 0, askedAt: null }, ...readApplyChecks(now).filter((e) => e.jobId !== jobId)]);
}

function quiet(): { closed: number; until: number } {
  try {
    const v = JSON.parse(localStorage.getItem(QUIET_KEY) ?? "null") as { closed?: unknown; until?: unknown } | null;
    return { closed: typeof v?.closed === "number" ? v.closed : 0, until: typeof v?.until === "number" ? v.until : 0 };
  } catch {
    return { closed: 0, until: 0 };
  }
}

function setQuiet(value: { closed: number; until: number } | null): void {
  try {
    if (value) localStorage.setItem(QUIET_KEY, JSON.stringify(value));
    else localStorage.removeItem(QUIET_KEY);
  } catch {
    /* Storage can be disabled. */
  }
}

/** The one press to ask this account about now, or null. */
export function dueApplyCheck(user: string, now = Date.now()): ApplyCheckEntry | null {
  if (now < quiet().until) return null;
  const mine = readApplyChecks(now).filter((e) => e.user === null || e.user === user);
  return mine.find((e) => (e.askedAt === null ? now - e.at >= AWAY_MS : now - e.askedAt >= ASK_AGAIN_MS)) ?? null;
}

/** It is on screen: counted at once, so a reload or another tab does not ask again. */
export function markAsked(jobId: string, now = Date.now()): void {
  write(readApplyChecks(now).map((e) => (e.jobId === jobId ? { ...e, asked: e.asked + 1, askedAt: now } : e)));
}

/** Answered for good, or found in the tracker already. */
export function settleApplyCheck(jobId: string, now = Date.now()): void {
  write(readApplyChecks(now).filter((e) => e.jobId !== jobId));
}

/** Any answer clears the count of closings; the second closing running starts the quiet week. */
export const noteAnswered = (): void => setQuiet(null);
export function noteClosed(now = Date.now()): void {
  const closed = quiet().closed + 1;
  setQuiet(closed >= QUIET_AFTER ? { closed: 0, until: now + QUIET_MS } : { closed, until: 0 });
}

/** The admin's screens, pages about the account itself, and the tools someone is in the middle of (the card would sit on the coach's Send, or on an interview). */
const NEVER_ON =
  /^\/(heroshima|print|probes|ad-frame|login|signup|verify-email|forgot-password|reset-password|account-deletion|extension-removed|dashboard\/(apply|onboarding|coach|jdqa|resume|cover|ats|prep))(\/|$)/;
export const mayAskOn = (pathname: string): boolean => !NEVER_ON.test(pathname);
