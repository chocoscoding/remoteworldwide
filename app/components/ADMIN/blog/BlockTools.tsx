"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Check, ChevronDown, CodeXml, Heading2, Heading3,
  Heading4, ImageIcon, IndentDecrease, IndentIncrease, Italic, Link2, List, ListChecks,
  ListOrdered, Pilcrow, Plus, Quote, Redo2, RemoveFormatting, StickyNote, Strikethrough,
  Table2, Underline, Undo2, Video,
} from "lucide-react";
import type { Quill, RangeStatic } from "react-quill-new";
import { LINE_SPACING } from "@/app/lib/blog/articleLayout";
import { insertTable } from "./tableStyle";

const BLOCKS = [
  ["Section heading", Heading2], ["Subheading", Heading3], ["Quote", Quote], ["Bulleted list", List],
  ["Callout", StickyNote], ["Table", Table2], ["Image", ImageIcon], ["Video", Video],
] as const;

const STYLES = [
  ["Paragraph", Pilcrow, {}], ["Heading 2", Heading2, { header: 2 }],
  ["Heading 3", Heading3, { header: 3 }], ["Heading 4", Heading4, { header: 4 }],
  ["Quote", Quote, { blockquote: true }], ["Code block", CodeXml, { "code-block": true }],
] as const;

export interface HistoryControls {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

type Menu = "insert" | "style" | "spacing" | "alignment";

// Let Quill handle its own dialogs, shortcuts and custom image uploader.
function nativeAction(editor: Quill, selector: string) {
  const toolbar = editor.getModule("toolbar") as { container: HTMLElement };
  toolbar.container.querySelector<HTMLButtonElement>("button.ql-" + selector)?.click();
}

// The browser's top layer sits above Grammarly even when the sticky toolbar is nested.
function showMenu(menu: HTMLDivElement | null) {
  if (!menu?.showPopover || !CSS.supports("top: anchor(bottom)")) return;
  menu.popover = "manual";
  if (!menu.matches(":popover-open")) menu.showPopover();
}

function insertBlock(editor: Quill, block: typeof BLOCKS[number][0]) {
  if (block === "Table") return insertTable(editor);
  if (block === "Image" || block === "Video") return nativeAction(editor, block.toLowerCase());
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

export default function BlockTools({ editor, canUndo, canRedo, onUndo, onRedo }: { editor: Quill } & HistoryControls) {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [format, setFormat] = useState<Record<string, unknown>>({});
  const [spacing, setSpacing] = useState("");
  const [metrics, setMetrics] = useState({ count: 0, size: 15, ratio: 1.62 });
  const ref = useRef<HTMLDivElement>(null);
  const range = useRef<RangeStatic | null>(null);

  useEffect(() => {
    function refresh() {
      const cursor = editor.getSelection();
      if (!cursor) return;
      range.current = cursor;
      const current = editor.getFormat(cursor);
      setFormat(current);
      setSpacing(Array.isArray(current.lineheight) ? "mixed" : String(current.lineheight || ""));
    }
    function outside(event: Event) {
      if (!ref.current?.contains(event.target as Node)) setMenu(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(null);
    }
    editor.on("editor-change", refresh);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      editor.off("editor-change", refresh);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [editor]);

  function toggle(next: Menu) {
    if (next === "spacing" && menu !== next) {
      const cursor = range.current;
      const lines = cursor ? editor.getLines(cursor.index, cursor.length || 1)
        : editor.getLines().filter(line => /^(P|LI)$/.test(line.domNode.nodeName));
      const values = new Set(lines.map(line => line.formats().lineheight || ""));
      setSpacing(values.size > 1 ? "mixed" : String([...values][0] || ""));
      const target = (lines[0]?.domNode ?? editor.root) as HTMLElement;
      const root = getComputedStyle(editor.root);
      const ratio = target.matches("h2,h3,h4") ? 1.24 : target.matches("blockquote") ? 1.65
        : target.matches("td,th") ? 1.45 : parseFloat(root.lineHeight) / parseFloat(root.fontSize);
      setMetrics({ count: cursor ? lines.length : 0, size: parseFloat(getComputedStyle(target).fontSize), ratio });
    }
    setMenu(menu === next ? null : next);
  }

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

  function applyStyle(style: typeof STYLES[number][2]) {
    const cursor = editor.getSelection(true);
    editor.formatLine(cursor.index, cursor.length || 1, {
      header: false, blockquote: false, "code-block": false, list: false, note: false, ...style,
    }, "user");
    editor.setSelection(cursor, "silent");
  }

  function action(name: string, value: string | boolean = true) {
    editor.focus();
    editor.format(name, name !== "align" && format[name] === value ? false : value, "user");
  }

  const Alignment = format.align === "center" ? AlignCenter : format.align === "right" ? AlignRight : AlignLeft;
  const styleLabel = Array.isArray(format.header) ? "Mixed" : format.header ? "Heading " + format.header : format.blockquote ? "Quote" : format["code-block"] ? "Code block" : "Paragraph";
  const heightLabel = spacing === "mixed" ? "Mixed" : spacing === "1" || spacing === "2" ? spacing + ".0" : spacing.replace("-", ".") || "Line height";

  return (
    <div className="block-tools" role="toolbar" aria-label="Article formatting" ref={ref}
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest("[aria-expanded]")) setMenu(null);
      }}>
      <button type="button" aria-expanded={menu === "insert"} onClick={() => toggle("insert")}>
        <Plus /> Insert
      </button>
      <i />
      <button type="button" aria-label="Paragraph style" aria-expanded={menu === "style"} onClick={() => toggle("style")}>
        {styleLabel}<ChevronDown />
      </button>
      <i />
      <button type="button" aria-label="Line height" aria-expanded={menu === "spacing"} onClick={() => toggle("spacing")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 3v18m-3-15 3-3 3 3M2 18l3 3 3-3M11 5h11M11 12h11M11 19h11" />
        </svg>
        {heightLabel}<ChevronDown />
      </button>
      <i />
      <button type="button" title="Bold" aria-pressed={!!format.bold} onClick={() => action("bold")}><Bold /></button>
      <button type="button" title="Italic" aria-pressed={!!format.italic} onClick={() => action("italic")}><Italic /></button>
      <button type="button" title="Underline" aria-pressed={!!format.underline} onClick={() => action("underline")}><Underline /></button>
      <button type="button" title="Strikethrough" aria-pressed={!!format.strike} onClick={() => action("strike")}><Strikethrough /></button>
      <i />
      <button type="button" title="Bulleted list" aria-pressed={format.list === "bullet"} onClick={() => action("list", "bullet")}><List /></button>
      <button type="button" title="Numbered list" aria-pressed={format.list === "ordered"} onClick={() => action("list", "ordered")}><ListOrdered /></button>
      <button type="button" title="Quote" aria-pressed={!!format.blockquote} onClick={() => action("blockquote")}><Quote /></button>
      <button type="button" title="Link" aria-pressed={!!format.link} onClick={() => nativeAction(editor, "link")}><Link2 /></button>
      <i />
      <button type="button" title="Decrease indent" onClick={() => nativeAction(editor, 'indent[value="-1"]')}><IndentDecrease /></button>
      <button type="button" title="Increase indent" onClick={() => nativeAction(editor, 'indent[value="+1"]')}><IndentIncrease /></button>
      <button type="button" title="Alignment" aria-expanded={menu === "alignment"} onClick={() => toggle("alignment")}><Alignment /></button>
      <i />
      <button type="button" title="Insert image" onClick={() => insertBlock(editor, "Image")}><ImageIcon /></button>
      <button type="button" title="Insert video" onClick={() => insertBlock(editor, "Video")}><Video /></button>
      <button type="button" title="Insert table" onClick={() => insertBlock(editor, "Table")}><Table2 /></button>
      <button type="button" title="Clear formatting" onClick={() => nativeAction(editor, "clean")}><RemoveFormatting /></button>
      <i />
      <button type="button" title="Undo" disabled={!canUndo} onClick={onUndo}><Undo2 /></button>
      <button type="button" title="Redo" disabled={!canRedo} onClick={onRedo}><Redo2 /></button>

      {menu === "insert" && <div ref={showMenu} className="block-options">
        {BLOCKS.map(([block, Icon]) => <button key={block} type="button" onClick={() => insertBlock(editor, block)}><Icon />{block}</button>)}
      </div>}
      {menu === "style" && <div ref={showMenu} className="block-options style-options">
        {STYLES.map(([label, Icon, style]) => <button key={label} type="button" aria-pressed={styleLabel === label}
          onClick={() => applyStyle(style)}><Icon />{label}</button>)}
        <button type="button" onClick={() => nativeAction(editor, "list")}><ListChecks />Checklist</button>
      </div>}
      {menu === "alignment" && <div ref={showMenu} className="block-options alignment-options">
        <button type="button" aria-pressed={!format.align} onClick={() => action("align", false)}><AlignLeft />Align left</button>
        <button type="button" aria-pressed={format.align === "center"} onClick={() => action("align", "center")}><AlignCenter />Center</button>
        <button type="button" aria-pressed={format.align === "right"} onClick={() => action("align", "right")}><AlignRight />Align right</button>
      </div>}
      {menu === "spacing" && <div ref={showMenu} className="block-options spacing-options">
        <strong>Line height</strong>
        <small>{metrics.count === 0 ? "All body paragraphs" : metrics.count > 1 ? metrics.count + " selected blocks" : "Current block"}</small>
        {LINE_SPACING.map(({ value, label, ratio }) => (
          <button key={label} type="button" aria-label={label} aria-pressed={spacing === value} onClick={() => applySpacing(value)}>
            {label}<small>{Number(((value ? ratio : metrics.ratio) * metrics.size).toFixed(1))}px</small>{spacing === value ? <Check /> : <span />}
          </button>
        ))}
      </div>}
    </div>
  );
}
