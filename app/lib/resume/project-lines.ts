/**
 * A project's text as the page prints it. It is stored as one string; two or more lines are its
 * bullets (owner, 2026-12-29: work written up from a chat folder or a repo has several points), and
 * one line stays the paragraph it always was. Everything that reads `detail` as plain text (the ATS
 * check, tailoring, cover letters) keeps reading it as it is.
 */
export const projectLines = (detail: string | undefined | null): string[] =>
  (detail ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[•▪–-]\s+/, "").trim())
    .filter(Boolean);
