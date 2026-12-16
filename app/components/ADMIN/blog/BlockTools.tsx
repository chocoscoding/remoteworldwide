"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ArrowUpDown, Plus } from "lucide-react";
import type { Quill, RangeStatic } from "react-quill-new";
import { LINE_SPACING } from "@/app/lib/blog/articleLayout";
import { insertTable } from "./tableStyle";

const BLOCKS = ["Section heading", "Subheading", "Quote", "Bulleted list", "Callout", "Table", "Image"] as const;

function insertBlock(editor: Quill, block: typeof BLOCKS[number]) {
  if (block === "Table") return insertTable(editor);
  if (block === "Image") {
    const toolbar = editor.getModule("toolbar") as { container: HTMLElement };
    toolbar.container.querySelector<HTMLButtonElement>("button.ql-image")?.click();
    return;
  }
  const { index } = editor.getSelection(true);
  const [line, offset] = editor.getLine(index);
  if (!line || editor.getFormat(index, 1).table) return;
  let start = index - offset;
  if (line.length() > 1) {
    start += line.length() - 1;
    editor.insertText(start, "\n", "user");
    start++;
  }
  editor.formatLine(start, 1, {
    header: block === "Section heading" ? 2 : block === "Subheading" ? 3 : false,
    blockquote: block === "Quote",
    list: block === "Bulleted list" ? "bullet" : false,
    note: block === "Callout" ? "tip" : false,
    "code-block": false,
    lineheight: false,
  }, "user");
  editor.setSelection(start, 0, "user");
}

export default function BlockTools({ editor }: { editor: Quill }) {
  const [menu, setMenu] = useState<"insert" | "spacing" | null>(null);
  const [spacing, setSpacing] = useState("");
  const [selected, setSelected] = useState<boolean | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const range = useRef<RangeStatic | null>(null);

  useEffect(() => {
    function refresh() {
      const cursor = editor.getSelection();
      if (!cursor) return;
      range.current = cursor;
      setSelected(cursor.length > 0);
      const current = editor.getFormat(cursor).lineheight;
      setSpacing(Array.isArray(current) ? "mixed" : String(current || ""));
    }
    function outside(event: Event) {
      if (!ref.current?.contains(event.target as Node)) setMenu(null);
    }
    editor.on("editor-change", refresh);
    document.addEventListener("pointerdown", outside);
    return () => {
      editor.off("editor-change", refresh);
      document.removeEventListener("pointerdown", outside);
    };
  }, [editor]);

  function applySpacing(value: string) {
    const cursor = range.current;
    setMenu(null);
    if (cursor) {
      editor.formatLine(cursor.index, cursor.length || 1, "lineheight", value || false, "user");
      editor.setSelection(cursor.index, cursor.length, "silent");
    } else {
      // Apply only to prose and list items, leaving headings, tables and quotes alone.
      const delta = editor.getContents().slice(0, 0);
      for (const line of editor.getLines()) {
        const tag = (line.domNode as HTMLElement).tagName;
        delta.retain(line.length() - 1).retain(1, tag === "P" || tag === "LI" ? { lineheight: value || null } : {});
      }
      editor.updateContents(delta, "user");
    }
    setSpacing(value);
  }

  return (
    <div className="block-tools" ref={ref} onMouseDown={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === "Escape") setMenu(null); }}>
      <button type="button" aria-expanded={menu === "insert"} onClick={() => setMenu(menu === "insert" ? null : "insert")}>
        <Plus size={16} /> Insert
      </button>
      {menu === "insert" && <div className="block-options">
        {BLOCKS.map((block) => <button key={block} type="button" onClick={() => { setMenu(null); insertBlock(editor, block); }}>{block}</button>)}
      </div>}
      <button type="button" aria-label="Line height" aria-expanded={menu === "spacing"} onClick={() => setMenu(menu === "spacing" ? null : "spacing")}>
        <ArrowUpDown size={16} />{spacing === "mixed" ? "Mixed" : spacing.replace("-", ".") || "Line height"}<ChevronDown size={14} />
      </button>
      {menu === "spacing" && <div className="block-options spacing-options">
        <strong>Line height</strong>
        <small>{selected === null ? "All body paragraphs" : selected ? "Selected blocks" : "Current block"}</small>
        {LINE_SPACING.map(({ value, label, ratio }) => (
          <button key={label} type="button" aria-pressed={spacing === value} onClick={() => applySpacing(value)}>
            {label}<small>{Number((ratio * 15).toFixed(1))}px</small>{spacing === value && <Check size={14} />}
          </button>
        ))}
      </div>}
    </div>
  );
}
