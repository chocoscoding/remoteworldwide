/** Shared by the writer, the preview and the public article. */
export const LINE_SPACING = [
  { value: "", inline: "default", label: "Default", ratio: 1.62 },
  { value: "1", inline: "100", label: "Single", ratio: 1 },
  { value: "1-15", inline: "115", label: "1.15", ratio: 1.15 },
  { value: "1-5", inline: "150", label: "1.5", ratio: 1.5 },
  { value: "2", inline: "200", label: "Double", ratio: 2 },
] as const;

// Quill treats a wrapped paragraph as one line. Locate the first and last
// displayed rows touched by a selection without inserting permanent breaks.
export function selectedRows(start: number, end: number, from: number, to: number, rowAt: (index: number) => number) {
  function boundary(row: number) {
    let low = start, high = end;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (rowAt(mid) < row) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  // A pixel of tolerance accommodates different weights on the same baseline.
  return {
    from: from <= start ? start : boundary(rowAt(from) - 1),
    to: to >= end ? end : boundary(rowAt(to - 1) + 1),
  };
}

export const articleSize = (size: number) => Math.max(13, Math.min(23, size));

export function outlineLabel(text: string) {
  return text.replace(/^\s*(?:\d+[.)]|step\s+\d+\s*[:.–—-])\s*/i, "") || text;
}

export function outlineLevel(levels: number[]) {
  return levels.includes(2) ? 2 : 3;
}

// Follow the reader from 40% to 70% of the unobscured area as they approach
// the end. Short last sections may never reach that line, even at full scroll.
export function activeSection(tops: number[], bodyBottom: number, height: number, inset = 0) {
  if (tops.length < 2) return 0;
  const available = Math.max(1, height - inset);
  const remaining = Math.max(0, bodyBottom - height);
  // Don't fast-forward a short post while its first heading is still in view.
  const shift = Math.max(0, Math.min(inset - tops[0], available * 0.3 - remaining / 2));
  const line = inset + available * 0.4 + shift;
  if (tops[0] > line) return 0;
  if (bodyBottom <= height + 1 && tops[0] < inset) return tops.length - 1;
  const next = tops.findIndex(top => top > line);
  return next === -1 ? tops.length - 1 : next - 1;
}

function comparable(text: string) {
  return text.replace(/&(?:amp|#38);/gi, "&").replace(/&(?:quot|#34);/gi, '"')
    .replace(/&(?:apos|#39|#x27);/gi, "'").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}

// Imported articles sometimes contain their title twice, or put each bullet
// in a separate list. Never remove a later heading or join ordered lists.
export function articleBlocks(html: string, title: string) {
  const body = html.replace(/<(p|h[1-6])(?:\s[^>]*)?>(?:\s|&nbsp;|<br\s*\/?>)*<\/\1>/gi, "");
  return body.replace(/^\s*<h([12])(?:\s[^>]*)?>((?:(?!<\/?h[1-6]\b)[\s\S])*?)<\/h\1>/i, (heading, _level, inner: string) => {
    if (/<(?:img|iframe|video)\b/i.test(inner)) return heading;
    return title && comparable(inner.replace(/<[^>]+>/g, "")) === comparable(title) ? "" : heading;
  }).replace(/<\/ul>\s*<ul>/gi, "");
}

export function readingProgress(top: number, bottom: number, height: number) {
  if (bottom <= height) return 1;
  if (top >= 0) return 0;
  return -top / (bottom - top - height);
}

// Quill creates additional empty <li> wrappers to represent nested lists.
// Only pair actual lines, and never interpolate arbitrary classes into markup.
export function listSpacing(html: string, classes: string[]) {
  const item = /<li( data-list="(?:checked|unchecked)")?>(?!<(?:ol|ul)>)/g;
  if (html.match(item)?.length !== classes.length) return html;
  let index = 0;
  return html.replace(item, (tag, attr = "") => {
    const styles = classes[index++].split(/\s+/).filter((name) =>
      name === "ql-align-center" || name === "ql-align-right" ||
      LINE_SPACING.some(({ value }) => value && name === "ql-line-height-" + value));
    return styles.length ? '<li' + attr + ' class="' + styles.join(" ") + '">' : tag;
  });
}
