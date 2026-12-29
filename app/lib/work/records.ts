// Work to CV (owner, 2026-12-29): what the backend's /api/agent/work hands over, and the few pure
// rules the My work page and the resume editor share. Pure: no React, no fetch.

export type Basis = "measured" | "told" | "counted" | "guess";
export interface Figure { value: string; what: string; basis: Basis }
export interface WorkItem { did: string; how?: string; result?: string; seen?: string; figures?: Figure[] }
export interface WorkEntry { id: string; as: "experience" | "project"; title: string; organisation: string; dates: string; link?: string; bullets: string[]; at: string }
export interface WorkRecord {
  _id: string;
  name: string;
  source?: string;
  kind?: string;
  organisation?: string;
  role?: string;
  part?: string;
  start?: string;
  end?: string;
  ongoing?: boolean;
  link?: string;
  coverage?: string;
  tools?: string[];
  items: WorkItem[];
  questions: string[];
  entries: WorkEntry[];
  usedIn: { resumeId: string; label: string }[];
  updatedAt: string;
}
export interface GithubLink { available: boolean; connected: boolean; login: string | null; manage: string | null }
export interface WorkPage { work: WorkRecord[]; prompt: string; github: GithubLink }

export interface GithubWork {
  repo: string;
  link?: string;
  languages?: string[];
  firstCommit?: string;
  lastCommit?: string;
  coverage?: string;
  pullRequests: { title: string; about?: string; merged?: string }[];
  commitsByMonth: Record<string, string[]>;
}

/** What the person can tick: merged pull requests first (each is a finished piece), then commits, newest first. */
export const workChoices = (work: GithubWork): WorkItem[] => {
  const seen = new Set<string>();
  const rows: WorkItem[] = [
    ...work.pullRequests.map((pull) => ({ did: pull.title, ...(pull.about ? { how: pull.about } : {}), seen: "Pull request" })),
    ...Object.entries(work.commitsByMonth)
      .sort(([a], [b]) => b.localeCompare(a))
      .flatMap(([, lines]) =>
        lines.map((line) => {
          const files = / \[([^\]]+)\]$/.exec(line);
          return { did: files ? line.slice(0, files.index) : line, seen: (files?.[1] ?? "Commit").slice(0, 160) };
        }),
      ),
  ];
  return rows.filter((row) => {
    const key = row.did.toLowerCase().replace(/\s*\(#\d+\)$/, "");
    if (row.did.trim().length < 3 || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const NUMBER = /(?<![\p{L}\d.,_-])\d+(?:[.,]\d+)*(?:\s?%|\s\p{L}+)?/gu;
const digits = (text: string) => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, ""));

/**
 * An item as the person left it. The writer uses a number only when its source is known, and a number
 * typed here is one the person told us, so it is listed as that. Only for text they changed: a number
 * the assistant wrote without a source is still a question.
 */
export const itemAsTyped = (before: WorkItem | undefined, now: WorkItem): WorkItem => {
  const figures = [...(now.figures ?? [])];
  for (const key of ["did", "result"] as const) {
    const text = now[key] ?? "";
    if (text === (before?.[key] ?? "")) continue;
    for (const value of text.match(NUMBER) ?? []) {
      const listed = figures.flatMap((figure) => digits(`${figure.value} ${figure.what}`));
      if (figures.length < 6 && digits(value).some((n) => !listed.includes(n))) figures.push({ value: value.trim(), what: "", basis: "told" });
    }
  }
  const { how, result, seen } = now;
  return { did: now.did.trim(), ...(how?.trim() ? { how } : {}), ...(result?.trim() ? { result: result.trim() } : {}), ...(seen ? { seen } : {}), figures };
};

/** The same work replaces itself; new work goes first. */
export const withWork = <T extends { id: string }>(entries: T[], entry: T): T[] =>
  entries.some((e) => e.id === entry.id) ? entries.map((e) => (e.id === entry.id ? { ...e, ...entry } : e)) : [entry, ...entries];
