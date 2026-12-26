// How people reach RemoteWorldwide and whether they pay (owner, 2026-12-26). The browser's half of
// the backend's contract (remoteworldwidebackend src/types/journey.ts):
//
// - `noteFirstTouch` writes the first-touch cookie on a signed-out visitor's first page: the utm
//   tags of that address, the host of the site that sent them and the page itself. Short keys, JSON,
//   SameSite=Lax, 90 days, and no id of any kind; the backend reads it once, when an account is
//   made (or a sign-in a prompt opened), and expires it.
// - `promptSeen` / `promptOpened` count a sign-in prompt with the cookieless page counts
//   (count.ts), as `/events/signin-prompt/<prompt>/seen|opened`. Opened also notes the prompt in the
//   cookie, so the backend can count the sign-up or sign-in it led to and keep it on a new account.

import { countEvent } from "./count";

export const HEARD_FROM = [
  ["google", "Google"],
  ["linkedin", "LinkedIn"],
  ["facebook", "Facebook"],
  ["youtube", "YouTube"],
  ["instagram", "Instagram"],
  ["threads", "Threads"],
  ["producthunt", "Product Hunt"],
  ["other", "Other"],
] as const;
export type HeardFrom = (typeof HEARD_FROM)[number][0];
export const HEARD_FROM_OTHER_MAX = 80;

/** Where a sign-in prompt sits; the backend files anything else under "other". */
export type SigninPrompt =
  | "navbar"
  | "job-apply"
  | "job-fit"
  | "job-bookmark"
  | "company-follow"
  | "discovery"
  | "tools-score"
  | "pricing"
  | "pod-invite"
  | "sprint"
  | "interview-prep"
  | "mcp"
  | "dashboard-gate"
  | "email-link"
  | "extension"
  | "other";
const PROMPTS: readonly SigninPrompt[] = [
  "navbar", "job-apply", "job-fit", "job-bookmark", "company-follow", "discovery", "tools-score", "pricing",
  "pod-invite", "sprint", "interview-prep", "mcp", "dashboard-gate", "email-link", "extension", "other",
];
export const promptOf = (value: unknown): SigninPrompt | null =>
  typeof value === "string" && (PROMPTS as readonly string[]).includes(value) ? (value as SigninPrompt) : null;

/** The query parameter /login and /signup read to know which prompt sent someone there. */
export const VIA_PARAM = "via";

const COOKIE = "rww_src";
const MAX_AGE = 90 * 24 * 60 * 60;
const OWN_HOST = /(^|\.)remoteworldwide\.(net|io)$|^localhost$|^127\.0\.0\.1$/;

type Source = { s?: string; m?: string; c?: string; t?: string; n?: string; r?: string; l?: string; f?: number; p?: string; pa?: number };

const read = (): Source | null => {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split(";").map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE}=`));
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw.slice(COOKIE.length + 1)));
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Source) : null;
  } catch {
    return null;
  }
};

const write = (value: Source): void => {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax${secure}`;
  } catch {
    // A note about where someone came from is never worth an error.
  }
};

const cut = (value: string | null | undefined, max = 100): string | undefined => {
  const v = (value ?? "").trim();
  return v ? v.slice(0, max) : undefined;
};

/**
 * On a signed-out visitor's page: writes the first touch if there is none yet. A visit that carries
 * utm tags replaces a first touch that had none (a direct visit, then the link we posted, is the
 * link's), and keeps any prompt already noted. Call it on every page; it only writes when it should.
 */
export function noteFirstTouch(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const q = url.searchParams;
  const tags: Source = {
    s: cut(q.get("utm_source") ?? q.get("ref") ?? (q.get("gclid") ? "google" : q.get("fbclid") ? "facebook" : q.get("li_fat_id") ? "linkedin" : null)),
    m: cut(q.get("utm_medium") ?? (q.get("gclid") ? "cpc" : null)),
    c: cut(q.get("utm_campaign")),
    t: cut(q.get("utm_term")),
    n: cut(q.get("utm_content")),
  };
  const tagged = Boolean(tags.s || tags.m || tags.c);
  const existing = read();
  if (existing && (!tagged || existing.s || existing.m || existing.c)) return;
  let referrer: string | undefined;
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : "";
    referrer = host && !OWN_HOST.test(host) ? host.slice(0, 120) : undefined;
  } catch {
    referrer = undefined;
  }
  write({
    ...tags,
    r: referrer ?? existing?.r,
    l: existing?.l ?? url.pathname.slice(0, 200),
    f: existing?.f ?? Date.now(),
    ...(existing?.p ? { p: existing.p, pa: existing.pa } : {}),
  });
}

const seenOnce = new Set<string>();

/** A sign-in prompt was on screen. Counted once per page load for each prompt. */
export function promptSeen(prompt: SigninPrompt): void {
  if (seenOnce.has(prompt)) return;
  seenOnce.add(prompt);
  countEvent(`signin-prompt/${prompt}/seen`);
}

/** They pressed it and the sign-in or sign-up form opened. Noted in the cookie for the backend. */
export function promptOpened(prompt: SigninPrompt | null | undefined): void {
  const p = prompt ?? "other";
  countEvent(`signin-prompt/${p}/opened`);
  if (typeof window === "undefined") return;
  const existing = read();
  if (!existing) noteFirstTouch();
  write({ ...(read() ?? {}), p, pa: Date.now() });
}

/** `/login?next=…` or `/signup?next=…` with the prompt that sent them. */
export function withVia(href: string, prompt: SigninPrompt): string {
  return `${href}${href.includes("?") ? "&" : "?"}${VIA_PARAM}=${prompt}`;
}
