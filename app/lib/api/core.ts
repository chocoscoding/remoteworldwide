// The isomorphic core of every backend call.
//
// This used to live inside `app/lib/backend.ts`, which imports `next/headers`
// at module scope and therefore cannot be reached from a client component. The
// logic itself — the error type, the envelope shape, the date reviver — was
// never server-specific, so it moves here and both callers import it:
//
//   server  -> app/lib/backend.ts   (forwards cookies via next/headers)
//   browser -> app/lib/api/client.ts (cookies are first-party via the rewrites)
//
// Because both go through `unwrapResponse`, a React Query hook and a server
// prefetch of the same endpoint return byte-identical, date-revived data. That
// is what makes SSR hydration safe: the cache the server fills and the cache
// the browser fills hold the same shapes.

import { SESSION_REFUSED_EVENT } from "@/app/lib/auth/sessionEnded";

/** Keys the backend sends as ISO strings and the UI wants as real Dates. */
const DATE_KEYS = new Set([
  "createdAt",
  "updatedAt",
  "publishedAt",
  "consentAt",
  "unsubscribedAt",
  "periodStart",
  "periodEnd",
  "nextRefillAt",
  "completedAt",
  "joinedAt",
  "subscribedAt",
]);

/**
 * Any refusal for want of credits (a 402), whatever it cost. The services' own sentences name the
 * price ("You need 2 credits to write a cover letter"), and the site names none (owner, 2026-11-10:
 * "remove all instance or places where you are telling the user how much credits they would spend").
 */
export const NOT_ENOUGH_CREDITS = "You don't have enough credits for this.";

export class BackendError extends Error {
  constructor(
    public status: number,
    message: string,
    /** A machine-readable reason, when the service sent one (e.g. "plan_required"). */
    public code: string | null = null,
    /** The plan tier a "plan_required" refusal asks for. */
    public requiredPlan: string | null = null,
    /** The refusal asks for the short popup: one line and "Upgrade to <plan>". */
    public brief = false,
  ) {
    super(status === 402 ? NOT_ENOUGH_CREDITS : message);
    this.name = "BackendError";
  }
}

/**
 * Fired on `window` when a call is refused for the account's plan: out of credits (402), or a
 * feature above its tier (403 "plan_required"). The dashboard's upgrade popup listens for it, so no
 * screen has to wire the popup itself; each keeps its own inline message as before.
 */
export const PLAN_LIMIT_EVENT = "rww:plan-limit";

export interface PlanLimitDetail {
  kind: "credits" | "plan";
  message: string;
  requiredPlan: string | null;
  /**
   * The short popup (owner, 2026-12-21): the refusal's one line and a single "Upgrade to <plan>",
   * with no plan cards. Free's five next best actions ask for it.
   */
  brief?: boolean;
}

/** Opens the upgrade popup from a path that does not end in `unwrapEnvelope` (the streamed ATS scan). */
export const signalPlanLimit = (detail: PlanLimitDetail): void => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<PlanLimitDetail>(PLAN_LIMIT_EVENT, { detail }));
};

const announcePlanLimit = (error: BackendError): void => {
  const kind = error.status === 402 ? "credits" : error.code === "plan_required" ? "plan" : null;
  if (kind) signalPlanLimit({ kind, message: error.message, requiredPlan: error.requiredPlan, brief: error.brief });
};

/** A refusal for the account's plan; the upgrade popup has already opened for it, so a screen needn't say it again. */
export const isPlanRefusal = (error: unknown): boolean => error instanceof BackendError && error.code === "plan_required";

/** Where an account whose address isn't proven yet is sent (the dashboard layout redirects there too). */
export const VERIFY_EMAIL_PATH = "/verify-email";

/**
 * Every signed-in route refuses an unproven address with 403 `email_unverified` (the backend and
 * the site's own /api/ai and extension routes). In the browser that is not an error to toast but a
 * screen to be on: the confirm-your-email page, once, however many calls were refused together.
 * The server leaves it to the dashboard layout, which redirects before any of this runs.
 */
let sentToVerify = false;
const sendToVerifyEmail = (error: BackendError): void => {
  if (error.status !== 403 || error.code !== "email_unverified" || typeof window === "undefined") return;
  if (sentToVerify || window.location.pathname === VERIFY_EMAIL_PATH) return;
  sentToVerify = true;
  window.location.assign(VERIFY_EMAIL_PATH);
};

/**
 * A 401 in the browser: the call was refused for want of a session. SessionWatch (root layout) asks
 * the backend whether the session really ended and signs the tab out if so; a signed-out visitor's
 * 401s, and any 401 that is not about the session, change nothing.
 */
const announceSessionRefused = (error: BackendError): void => {
  if (error.status !== 401 || typeof window === "undefined") return;
  window.dispatchEvent(new Event(SESSION_REFUSED_EVENT));
};

/**
 * Walks a parsed JSON payload turning known date keys into `Date` objects.
 *
 * Exported because the query-cache persister has to run it again on restore:
 * `JSON.stringify` writes a Date as an ISO string, so a cache entry read back
 * from localStorage would hand components strings where they expect Dates and
 * every `date-fns` call downstream would throw.
 */
export function revive(value: unknown, key?: string): unknown {
  if (Array.isArray(value)) return value.map((v) => revive(v));
  if (value && typeof value === "object") {
    if (value instanceof Date) return value;
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, revive(v, k)]));
  }
  if (typeof value === "string" && key && DATE_KEYS.has(key)) return new Date(value);
  return value;
}

/**
 * The backend's response envelope is `{ data, message }`. Callers only ever
 * want `data`, so unwrapping happens here rather than at thirty call sites —
 * the storefront's one genuinely good API convention.
 */
export async function unwrapResponse<T>(res: Response): Promise<T> {
  return (await unwrapEnvelope<T>(res)).data;
}

/**
 * The same, keeping the envelope's `message` — for the rare answer that is a
 * success with a caveat worth showing in the service's own words (a cover
 * letter written, but not saved to the library).
 */
export async function unwrapEnvelope<T>(res: Response): Promise<{ data: T; message: string }> {
  const json = (await res.json().catch(() => null)) as { data?: unknown; message?: string } | null;
  if (!res.ok) {
    const reason = (json?.data ?? null) as { code?: unknown; requiredPlan?: unknown; brief?: unknown } | null;
    const error = new BackendError(
      res.status,
      json?.message ?? res.statusText,
      typeof reason?.code === "string" ? reason.code : null,
      typeof reason?.requiredPlan === "string" ? reason.requiredPlan : null,
      reason?.brief === true,
    );
    announcePlanLimit(error);
    sendToVerifyEmail(error);
    announceSessionRefused(error);
    throw error;
  }
  return { data: revive(json?.data) as T, message: json?.message ?? "" };
}

/**
 * `unknown` -> a sentence a person can act on.
 *
 * Ported from the storefront's `handleApiError`, with one difference that
 * matters: there it is exported and then barely called, so users still see raw
 * error strings. Here every mutation's `onError` routes through it, so the
 * toast copy is decided in one place.
 */
export function apiMessage(error: unknown): string {
  if (error instanceof BackendError) {
    // A message the backend wrote is more specific than anything generic.
    if (error.message && error.message !== "Internal Server Error") return error.message;
    switch (error.status) {
      case 400:
        return "Something in that request wasn't right. Check the fields and try again.";
      case 401:
        return "Your session has expired. Sign in again to continue.";
      case 403:
        return "You don't have access to that.";
      case 404:
        return "We couldn't find that.";
      case 409:
        return "That conflicts with something that already exists.";
      case 413:
        return "That file is too large.";
      case 415:
        return "That file type isn't supported.";
      case 429:
        return "Too many requests. Give it a moment.";
      default:
        return error.status >= 500 ? "Our server had a problem. Try again shortly." : "That didn't work.";
    }
  }
  // A fetch that never reached the server rejects with a TypeError.
  if (error instanceof TypeError) return "Can't reach the server. Check your connection.";
  if (error instanceof Error && error.name === "AbortError") return "That request was cancelled.";
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong.";
}

/** Retry reads, but never a 4xx — the request is wrong, repeating won't fix it. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof BackendError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 3;
}
