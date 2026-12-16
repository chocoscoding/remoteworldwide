"use client";

import { useEffect, useRef, useState } from "react";
import { outlineLabel } from "@/app/lib/blog/articleLayout";
import type { TocEntry } from "@/app/lib/blog/render";

export default function TableOfContents({ entries, editor = false }: { entries: TocEntry[]; editor?: boolean }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);

  function headings() {
    const root = nav.current?.closest(editor ? ".writing-grid" : ".reading-grid");
    return root?.querySelectorAll<HTMLElement>((editor ? ".ql-editor " : "[data-reading-body] ") + "h" + entries[0]?.level);
  }

  useEffect(() => {
    if (!entries.length) return;
    const root = nav.current?.closest(editor ? ".writing-grid" : ".reading-grid");
    if (!root) return;
    const nodes = root.querySelectorAll<HTMLElement>((editor ? ".ql-editor " : "[data-reading-body] ") + "h" + entries[0].level);
    let frame = 0;
    function update() {
      frame = 0;
      if (!nav.current?.offsetWidth) return;
      let index = 0;
      nodes.forEach((node, i) => { if (node.getBoundingClientRect().top <= 168) index = i; });
      setCurrent(index);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(nav.current!);
    document.addEventListener("scroll", schedule, true);
    schedule();
    return () => {
      observer.disconnect();
      document.removeEventListener("scroll", schedule, true);
      cancelAnimationFrame(frame);
    };
  }, [entries, editor]);

  useEffect(() => {
    const list = nav.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!list || !row || list.scrollHeight <= list.clientHeight) return;
    if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop - list.clientHeight / 3;
    }
  }, [current]);

  function jump(entry: TocEntry, i: number) {
    const node = editor ? headings()?.[i] : document.getElementById(entry.id);
    if (!node) return;
    const details = nav.current?.closest("details");
    if (details) details.open = false;
    node.scrollIntoView({ block: "start" });
    setCurrent(i);
    if (!editor && !nav.current?.closest("[data-preview]")) window.history.replaceState(window.history.state, "", "#" + entry.id);
  }

  if (!entries.length) return null;
  return (
    <nav ref={nav} className="article-outline" aria-label="Outline" data-lenis-prevent>
      {entries.map((entry, i) => (
        <button type="button" key={entry.id} aria-current={current === i ? "location" : undefined} onClick={() => jump(entry, i)}>
          <b>{i + 1}</b><span>{outlineLabel(entry.text)}</span>
        </button>
      ))}
    </nav>
  );
}
