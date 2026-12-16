"use client";

import { useEffect, useRef, useState } from "react";
import { activeSection, outlineLabel } from "@/app/lib/blog/articleLayout";
import type { TocEntry } from "@/app/lib/blog/render";

export default function TableOfContents({ entries, editor = false }: { entries: TocEntry[]; editor?: boolean }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);
  const jumpTarget = useRef<{ node: HTMLElement; top: number } | null>(null);

  function headings() {
    const root = nav.current?.closest(editor ? ".writing-grid" : ".reading-grid");
    return root?.querySelectorAll<HTMLElement>((editor ? ".ql-editor " : "[data-reading-body] ") + "h" + entries[0]?.level);
  }

  useEffect(() => {
    if (!entries.length) return;
    const root = nav.current?.closest(editor ? ".writing-grid" : ".reading-grid");
    if (!root) return;
    let frame = 0;
    function update() {
      frame = 0;
      if (!nav.current?.offsetWidth) return;
      // Quill mounts asynchronously and can replace headings after edits.
      const body = root?.querySelector<HTMLElement>(editor ? ".ql-editor" : "[data-reading-body]");
      if (!body) return;
      const nodes = body.querySelectorAll<HTMLElement>("h" + entries[0].level);
      if (!nodes.length) return;
      const target = jumpTarget.current;
      if (target && body.contains(target.node) && Math.abs(target.node.getBoundingClientRect().top - target.top) < 1) return;
      jumpTarget.current = null;
      const bar = root?.closest(".blog-writer")?.querySelector(".writing-bar");
      const toolbar = editor ? root?.querySelector(".block-tools") : null;
      const inset = (bar?.getBoundingClientRect().bottom ?? 0) + (toolbar ? toolbar.clientHeight + 8 : 0);
      const bottom = (body.lastElementChild ?? body).getBoundingClientRect().bottom;
      setCurrent(activeSection(Array.from(nodes, node => node.getBoundingClientRect().top), bottom, window.innerHeight, inset));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(nav.current!);
    window.addEventListener("resize", schedule);
    document.addEventListener("scroll", schedule, true);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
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
    node.scrollIntoView({ block: "start", behavior: "instant" });
    // An explicit jump wins when two late headings share a scroll position.
    jumpTarget.current = { node, top: node.getBoundingClientRect().top };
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
