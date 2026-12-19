// Inbox replies (2026-12-19): the few marks a reply may carry, read the same way the backend formats
// the mail it sends (remoteworldwidebackend src/services/mail/replyFormat.ts, keep the two in step).
// `**bold**`, `_italic_` or `*italic*`, `[words](https://link)`, bare links, "- " or "1. " lines as
// lists, a blank line between paragraphs. Pure, so the thread view and the reply preview share it.

export type ReplyBlock = { kind: "p"; lines: string[] } | { kind: "ul" | "ol"; items: string[] };

/** One piece of a line: plain words, bold, italic, or a link (whose words may be bold or italic). */
export type ReplyPiece =
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "em"; text: string }
  | { kind: "link"; href: string; pieces: ReplyPiece[] };

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBER = /^\s*\d{1,3}[.)]\s+(.*)$/;

export function replyBlocks(text: string): ReplyBlock[] {
  const blocks: Array<ReplyBlock | null> = [];
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      blocks.push(null);
      continue;
    }
    const bullet = line.match(BULLET);
    const number = bullet ? null : line.match(NUMBER);
    const kind = bullet ? "ul" : number ? "ol" : "p";
    const content = bullet ? bullet[1] : number ? number[1] : line;
    const prev = blocks[blocks.length - 1];
    if (prev && prev.kind === kind) {
      if (prev.kind === "p") prev.lines.push(content);
      else prev.items.push(content);
    } else blocks.push(kind === "p" ? { kind, lines: [content] } : { kind, items: [content] });
  }
  return blocks.filter((b): b is ReplyBlock => b !== null);
}

const SAFE_URL = /^(https?:\/\/|mailto:)/i;
const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)|((?:https?:\/\/|mailto:)[^\s<>]*[^\s<>.,;:!?)\]'"])/g;
// Bold first, then either italic, each needing words right inside its marks.
const MARK = /\*\*(?=\S)(.+?)(?<=\S)\*\*|(^|[\s(])_(?=\S)(.+?)(?<=\S)_(?=$|[\s).,;:!?])|(^|[\s(])\*(?=[^\s*])([^*]+?)(?<=\S)\*(?=$|[\s).,;:!?])/g;

function marks(text: string): ReplyPiece[] {
  const out: ReplyPiece[] = [];
  let last = 0;
  const push = (piece: ReplyPiece) => {
    if (piece.kind === "text" && !piece.text) return;
    out.push(piece);
  };
  for (const m of text.matchAll(MARK)) {
    const at = m.index ?? 0;
    const [whole, bold, leadU, italicU, leadS, italicS] = m;
    const lead = leadU ?? leadS ?? "";
    push({ kind: "text", text: text.slice(last, at) + lead });
    push(bold !== undefined ? { kind: "strong", text: bold } : { kind: "em", text: italicU ?? italicS ?? "" });
    last = at + whole.length;
  }
  push({ kind: "text", text: text.slice(last) });
  return out;
}

/** A line's pieces. Links are cut out first, so a URL never gets bold or italic inside it. */
export function replyPieces(line: string): ReplyPiece[] {
  const out: ReplyPiece[] = [];
  let last = 0;
  for (const m of line.matchAll(LINK)) {
    const [whole, label, href, bare] = m;
    const at = m.index ?? 0;
    out.push(...marks(line.slice(last, at)));
    const url = href ?? bare ?? "";
    if (SAFE_URL.test(url)) out.push({ kind: "link", href: url, pieces: marks(label ?? bare ?? url) });
    else out.push(...marks(whole));
    last = at + whole.length;
  }
  out.push(...marks(line.slice(last)));
  // Plain words on both sides of a link that was not one read as one piece.
  return out.reduce<ReplyPiece[]>((merged, piece) => {
    const prev = merged[merged.length - 1];
    if (prev?.kind === "text" && piece.kind === "text") prev.text += piece.text;
    else merged.push(piece);
    return merged;
  }, []);
}

/** True when the text uses any mark, so a view can skip the formatter for plain text. */
export const hasReplyMarks = (text: string): boolean => {
  const blocks = replyBlocks(text);
  if (blocks.some((b) => b.kind !== "p")) return true;
  return blocks.some((b) => b.kind === "p" && b.lines.some((l) => replyPieces(l).some((p) => p.kind !== "text")));
};
