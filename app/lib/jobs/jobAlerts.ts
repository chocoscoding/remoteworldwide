// "Jobs like this by email" on the public job page: what this browser remembers about it, and the
// request that joins the list. Kept apart from the component so both places on the page (the strip
// under its buttons and the slide-in) read one answer.

const STATE_KEY = "rww:job-alerts";
const VIEWED_KEY = "rww:job-alerts-viewed";
const SHOWN_KEY = "rww:job-alerts-shown";
/** The address the guides' forms remember too (LeadMagnetCard.tsx). */
const EMAIL_KEY = "rww_lead_email";
const DISMISSED_MS = 30 * 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Pure: whether what was remembered still keeps the slide-in away at `now`. */
export const staysAway = (saved: string | null, now: number): boolean => {
  if (saved === "joined") return true;
  const at = Number(saved?.startsWith("dismissed:") ? saved.slice("dismissed:".length) : NaN);
  return Number.isFinite(at) && now - at < DISMISSED_MS;
};

/** Pure: the jobs opened in this tab once `jobId` is added, latest last. */
export const withViewed = (raw: string | null, jobId: string): string[] => {
  let list: unknown = [];
  try {
    list = raw ? JSON.parse(raw) : [];
  } catch {
    /* Not ours: start again. */
  }
  const ids = Array.isArray(list) ? list.filter((id): id is string => typeof id === "string" && id !== jobId) : [];
  return [...ids, jobId].slice(-20);
};

export const looksLikeEmail = (value: string): boolean => EMAIL_RE.test(value.trim());

const listeners = new Set<() => void>();
export const onJobAlertsChange = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const readJobAlerts = (): string | null => {
  try {
    return localStorage.getItem(STATE_KEY);
  } catch {
    return null;
  }
};

const remember = (value: string) => {
  try {
    localStorage.setItem(STATE_KEY, value);
  } catch {
    /* Storage can be disabled. */
  }
  listeners.forEach((listener) => listener());
};

export const dismissJobAlerts = () => remember(`dismissed:${Date.now()}`);

export const savedEmail = (): string => {
  try {
    return localStorage.getItem(EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
};

/** Records this job, and says whether the slide-in is due: a second job in this tab, never shown in it before. */
export const slideInDue = (jobId: string): boolean => {
  try {
    const viewed = withViewed(sessionStorage.getItem(VIEWED_KEY), jobId);
    sessionStorage.setItem(VIEWED_KEY, JSON.stringify(viewed));
    return viewed.length >= 2 && !sessionStorage.getItem(SHOWN_KEY) && !staysAway(readJobAlerts(), Date.now());
  } catch {
    // With storage off there is no telling whether they have seen it: leave them be.
    return false;
  }
};

export const markSlideInShown = () => {
  try {
    sessionStorage.setItem(SHOWN_KEY, "1");
  } catch {
    /* Storage can be disabled. */
  }
};

/** Joins the list. Null when it worked, else the line to show. */
export async function joinJobAlerts(input: { email: string; jobSlug: string; website: string }): Promise<string | null> {
  try {
    const res = await fetch("/api/mail/job-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      return body?.message || "Couldn't save that. Try again.";
    }
  } catch {
    return "Couldn't reach the server. Try again.";
  }
  try {
    localStorage.setItem(EMAIL_KEY, input.email);
  } catch {
    /* Storage can be disabled. */
  }
  remember("joined");
  return null;
}
