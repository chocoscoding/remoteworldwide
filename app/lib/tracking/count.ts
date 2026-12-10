/**
 * Cookieless page counts (POST /api/track/count, rewritten to the backend). One request per view,
 * carrying only the path: no cookie is read or written, nothing is stored in the browser, and no id
 * of any kind is sent, so it needs no consent. The backend folds the path (`/jobs/:slug`) and adds
 * one to that day's row. `countEvent` counts a moment the same way, as `/events/<name>`
 * (lowercase letters, digits, dashes and slashes, e.g. "apply-nudge/shown").
 */
const ENDPOINT = "/api/track/count";

export function countPath(path: string): void {
  if (typeof window === "undefined" || !path.startsWith("/")) return;
  const body = JSON.stringify({ path: path.slice(0, 300) });
  try {
    // keepalive: a count sent as the page goes still arrives. `credentials: "omit"` so not even the
    // session cookie rides along; the backend reads no identity on this route anyway.
    void fetch(ENDPOINT, { method: "POST", body, keepalive: true, credentials: "omit", headers: { "content-type": "application/json" } }).catch(() => undefined);
  } catch {
    // A count is never worth an error.
  }
}

export function countEvent(name: string): void {
  if (/^[a-z0-9\-/]{1,80}$/.test(name)) countPath(`/events/${name}`);
}
