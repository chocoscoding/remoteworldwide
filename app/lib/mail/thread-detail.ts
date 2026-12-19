import type { ThreadDetail, ThreadPerson } from "./types";

/** Both the current flat API and older, nested conversation responses. */
export function threadDetail(raw: unknown): ThreadDetail {
  if (!raw || typeof raw !== "object") throw new Error("Missing conversation");
  const { thread, messages, person, ...fields } = raw as Partial<ThreadDetail> & Record<string, unknown>;
  const header = thread ?? fields;
  if (!header.id || !header.email) throw new Error("Invalid conversation");
  const engagement: unknown = person?.engagement;
  const level = engagement && typeof engagement === "object" && "level" in engagement ? engagement.level : engagement;
  return {
    thread: header as ThreadDetail["thread"],
    messages: Array.isArray(messages) ? messages : [],
    person: person ? { ...person, engagement: typeof level === "string" ? (level as ThreadPerson["engagement"]) : null } : null,
  };
}
