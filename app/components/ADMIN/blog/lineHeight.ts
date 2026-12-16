import type { Quill, RangeStatic } from "react-quill-new";
import { LINE_SPACING, selectedRows } from "@/app/lib/blog/articleLayout";

export const LINE_HEIGHTS = LINE_SPACING.map(({ value }) => value).filter(Boolean);

let registered = false;

export function registerLineHeight(QuillClass: typeof Quill) {
  if (registered) return;
  registered = true;
  const { ClassAttributor, Scope } = QuillClass.import("parchment");
  const block = new ClassAttributor("lineheight", "ql-line-height", { scope: Scope.BLOCK, whitelist: [...LINE_HEIGHTS] });
  // Parchment looks up a class by everything before its last hyphen.
  // For existing 1-15 and 1-5 values, resolve that prefix to the same format.
  class DecimalHeight extends ClassAttributor {
    override value(node: HTMLElement) { return block.value(node); }
  }
  QuillClass.register({
    "formats/leading": new ClassAttributor("leading", "ql-leading", {
      scope: Scope.INLINE, whitelist: LINE_SPACING.map(option => option.inline),
    }),
    "formats/note": new ClassAttributor("note", "ql-note", { scope: Scope.BLOCK, whitelist: ["tip"] }),
    "formats/decimalHeight": new DecimalHeight("lineheight", "ql-line-height-1", { scope: Scope.BLOCK }),
    "formats/lineheight": block,
  }, true);
}

export function currentSpacing(format: Record<string, unknown>) {
  if (Array.isArray(format.leading) || Array.isArray(format.lineheight)) return "mixed";
  return LINE_SPACING.find(option => option.inline === format.leading)?.value ?? String(format.lineheight || "");
}

export function spacingLines(editor: Quill, cursor: RangeStatic | null) {
  return cursor ? editor.getLines(cursor.index, cursor.length || 1)
    : editor.getLines().filter(line => /^(P|LI)$/.test(line.domNode.nodeName));
}

// One delta keeps a multi-line change in a single undo step. Whole paragraphs
// retain the existing block format. Partial paragraphs use inline runs so the
// selected words can reflow on a different screen without changing the text.
export function setLineSpacing(editor: Quill, cursor: RangeStatic | null, value: string) {
  const choice = LINE_SPACING.find(option => option.value === value);
  if (!choice) return;
  const delta = editor.getContents(0, 0);
  let offset = 0;
  for (const line of spacingLines(editor, cursor)) {
    if (line.domNode.nodeName === "IFRAME") continue;
    const start = editor.getIndex(line);
    const end = start + line.length() - 1;
    if (cursor?.length && cursor.index === end && start !== end) continue;
    const selection = cursor?.length && start < end
      ? selectedRows(start, end, cursor.index, cursor.index + cursor.length, i => editor.getBounds(i, 1)?.top ?? 0)
      : null;
    delta.retain(start - offset);
    const base = LINE_SPACING.find(option => option.value === line.formats().lineheight)?.inline ?? "default";
    const matches = (index: number, length: number) => editor.getContents(index, length).ops
      .every(op => (op.attributes?.leading ?? base) === choice.inline);
    // Collapse a uniform result back to one block, including a reset to Default.
    if (!selection || (matches(start, selection.from - start) && matches(selection.to, end - selection.to))) {
      delta.retain(end - start, { leading: null }).retain(1, { lineheight: value || null });
    } else {
      // Give unselected text its original height explicitly. Otherwise the
      // paragraph's own line box would prevent a tighter selection shrinking.
      const keep = (index: number, length: number) => {
        for (const op of editor.getContents(index, length).ops) {
          const size = typeof op.insert === "string" ? op.insert.length : 1;
          delta.retain(size, op.attributes?.leading ? undefined : { leading: base });
        }
      };
      keep(start, selection.from - start);
      delta.retain(selection.to - selection.from, { leading: choice.inline });
      keep(selection.to, end - selection.to);
      delta.retain(1, { lineheight: null });
    }
    offset = end + 1;
  }
  editor.updateContents(delta, "user");
  if (cursor) editor.setSelection(cursor, "silent");
}
