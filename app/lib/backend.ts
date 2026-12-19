// Server-side backend calls.
//
// The error type, envelope unwrapping and date reviving now live in
// `app/lib/api/core.ts` so the browser can use them too — this file is only
// the server-specific half: reading the incoming request's cookies and
// forwarded IP out of `next/headers` and passing them along. `BackendError` is
// re-exported so the many `libs/*.ts` callers that import it from here keep
// working unchanged.

import { headers } from "next/headers";
import { forgetSession } from "@/auth";
import { redirectEndedSession } from "@/app/lib/auth/sessionEndedAction";
import { BackendError, unwrapResponse } from "@/app/lib/api/core";
import { clientIpHeaders } from "@/app/lib/api/clientIp";

export { BackendError };

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

/** A backend (Mongo) id: 24 hex characters, the only shape any `:id` route takes (isMongoId). */
export const isObjectId = (value: unknown): value is string => typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

/**
 * An id as one path segment of a backend call.
 *
 * A server action's arguments are whatever its caller sends, and an id pasted
 * raw into `/lead-magnets/${id}` is a path: fetch's URL parser collapses `..`
 * and `%2e%2e`, so `../../../account/sign-in/google` turned "delete this lead
 * magnet" into DELETE /api/account/sign-in/google under the caller's cookie.
 * encodeURIComponent alone is not enough — it leaves a bare `..` intact — so
 * the shape check is what closes it. Refused as a 400, like the backend would.
 */
export function idSegment(id: unknown): string {
  if (!isObjectId(id)) throw new BackendError(400, "That id is not valid");
  return encodeURIComponent(id);
}

export interface BackendInit {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  session?: boolean;
}

export async function backend<T>(path: string, init: BackendInit = {}): Promise<T> {
  return unwrapResponse<T>(await send(path, init));
}

/**
 * The same, for the few lists that send their total beside `data` rather than inside it (the
 * board's `GET /jobs` search and `GET /companies`), as the Prisma routes they replaced did.
 */
export async function backendWithCount<T>(path: string, init: BackendInit = {}): Promise<{ data: T; count: number }> {
  const res = await send(path, init);
  const count = res.ok ? Number((await res.clone().json().catch(() => null))?.count ?? 0) : 0;
  return { data: await unwrapResponse<T>(res), count };
}

/** The job board's cache tags. An admin write expires its tag (libs/query.ts), so the next render reads fresh. */
// `jobs` is the board's LISTS (counts, latest, filters' numbers). One listing's own page is not
// on it: it carries its own tag plus `jobPages`. Every page or data entry a render touches
// collects that fetch's tags, so when listings carried `jobs`, posting one job expired all
// ~2,000 cached job pages and the crawlers rebuilt them (Vercel logs, 2026-11-05).
export const BOARD_TAGS = { jobs: "board:jobs", jobPages: "board:job-pages", companies: "board:companies", filters: "board:filters" } as const;

/** How long a listing's cached page and read live, unless it expires sooner (see the job page). */
export const JOB_PAGE_REVALIDATE_S = 86_400;

/** One listing's own tag. The slug may arrive URL-encoded from params or raw from the backend. */
export function jobPageTag(slug: string): string {
  let plain = slug;
  try { plain = decodeURIComponent(slug); } catch { /* A stray % stays as it is. */ }
  return `board:job:${plain}`;
}

/**
 * The cache settings for one listing's read (GET /api/jobs/:slug). Both pages that read it (the
 * public /jobs/[id] and the dashboard copy) share one data-cache entry, because tags and
 * revalidate are not part of its key, so they must name the same tags: a listing write expires
 * its own tag, a company edit (its panel is on every listing) expires `jobPages`.
 */
export function jobReadCache(slug: string, revalidate = JOB_PAGE_REVALIDATE_S): { revalidate: number; tags: string[] } {
  return { revalidate, tags: [jobPageTag(slug), BOARD_TAGS.jobPages] };
}

/**
 * A public read that stays in Next's data cache, for pages that are cached themselves (the home
 * page, the waitlist page) or read the same thing on every render (a job page, a company page).
 * `backend()` reads the incoming request's headers, which makes a page render per request; this
 * names no visitor and sends no cookie, so the backend counts it as this server speaking for itself.
 */
const reviewedContentHeaders = (path: string): Record<string, string> =>
  path.startsWith("/blog/") || path.startsWith("/jobs")
    ? { "x-rww-content-revision": "2026-12-09" }
    : {};

export async function backendCached<T>(path: string, cache: { revalidate: number; tags: string[] }): Promise<T> {
  const res = await fetch(`${BACKEND_URL}/api${path}`, {
    headers: { accept: "application/json", ...clientIpHeaders(new Headers()), ...reviewedContentHeaders(path) },
    next: cache,
  });
  return unwrapResponse<T>(res);
}

/** The sitemap and public directories use the same read-only batches of catalogue filters. */
export async function cachedLandingCounts(landings: { key: string; query: unknown }[]) {
  const path = "/jobs/landing-counts";
  const res = await fetch(`${BACKEND_URL}/api${path}`, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", ...clientIpHeaders(new Headers()), ...reviewedContentHeaders(path) },
    body: JSON.stringify({ landings }),
    next: { revalidate: 300, tags: [BOARD_TAGS.jobs] },
  });
  return unwrapResponse<{ key: string; count: number; updatedAt: string | null }[]>(res);
}

/** backendCached for a list that sends its total beside `data` (see backendWithCount). */
export async function backendCachedWithCount<T>(path: string, cache: { revalidate: number; tags: string[] }): Promise<{ data: T; count: number }> {
  const res = await fetch(`${BACKEND_URL}/api${path}`, {
    headers: { accept: "application/json", ...clientIpHeaders(new Headers()), ...reviewedContentHeaders(path) },
    next: cache,
  });
  const count = res.ok ? Number((await res.clone().json().catch(() => null))?.count ?? 0) : 0;
  return { data: await unwrapResponse<T>(res), count };
}

export async function backendCachedOrNull<T>(path: string, cache: { revalidate: number; tags: string[] }): Promise<T | null> {
  try {
    return await backendCached<T>(path, cache);
  } catch (error) {
    if (error instanceof BackendError && error.status === 404) return null;
    throw error;
  }
}

async function send(path: string, init: BackendInit): Promise<Response> {
  const h: Record<string, string> = { accept: "application/json" };
  // A FormData body (an upload made on the user's behalf, e.g. onboarding's
  // "save a built resume to My documents") goes as multipart, untouched: no
  // content-type by hand, because only fetch knows the boundary it writes —
  // the same rule as the browser's `app/lib/api/client.ts`.
  const multipart = init.body instanceof FormData;
  if (init.body !== undefined && !multipart) h["content-type"] = "application/json";
  const incoming = await headers();
  // The visitor's address, for the backend's per-IP limiters and logs (`trust proxy` 1
  // makes req.ip its last entry). Only as honest as the edge in front of this server:
  // Next keeps a header the client sent, and the /api rewrites in next.config.mjs pass
  // it on verbatim, so dropping it here would close nothing. The edge has to set or
  // append X-Forwarded-For itself. Identity never rides on it; that is the cookie alone.
  const forwarded = incoming.get("x-forwarded-for");
  if (forwarded) h["x-forwarded-for"] = forwarded;
  // What the backend's limiters actually count by: X-Forwarded-For above never gets past the
  // backend's own proxy intact, so the visitor is named in a header only this server can vouch for.
  Object.assign(h, clientIpHeaders(incoming));
  if (init.session) {
    const cookie = incoming.get("cookie");
    if (cookie) h.cookie = cookie;
  }
  const res = await fetch(`${BACKEND_URL}/api${path}`, {
    method: init.method ?? "GET",
    headers: h,
    body: init.body === undefined ? undefined : multipart ? (init.body as FormData) : JSON.stringify(init.body),
    cache: "no-store",
  });
  // The backend's guards answer 401 only for a missing or dead session (middleware/auth.ts), so
  // this one is over: drop the answer auth() holds for it, and the next render finds them signed out.
  // Inside a server action, also send them to sign in now (app/lib/auth/sessionEndedAction.ts).
  if (res.status === 401 && h.cookie) {
    forgetSession(h.cookie);
    await redirectEndedSession();
  }
  return res;
}

export async function backendOrNull<T>(path: string, init: BackendInit = {}): Promise<T | null> {
  try {
    return await backend<T>(path, init);
  } catch (error) {
    if (error instanceof BackendError && error.status === 404) return null;
    throw error;
  }
}
