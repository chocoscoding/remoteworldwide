"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Bookmark, Check, ChevronDown, Link2, List, Minus, Plus } from "lucide-react";
import { articleSize, readingProgress } from "@/app/lib/blog/articleLayout";
import type { TocEntry } from "@/app/lib/blog/render";
import TableOfContents from "./TableOfContents";

interface ReadingProps {
  url: string;
  entries: TocEntry[];
  children: ReactNode;
  byline: ReactNode;
  closing: ReactNode;
  download: ReactNode;
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("reading-bookmark", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("reading-bookmark", listener);
  };
}

export default function ReadingLayout({ url, entries, children, byline, closing, download }: ReadingProps) {
  const body = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(15);

  const [message, setMessage] = useState("");
  const [open, setOpen] = useState("");
  const storageKey = "rww:reading:" + url;

  const saved = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(storageKey) === "1"; } catch { return false; }
  }, () => false);

  useEffect(() => {
    const el = body.current;
    if (!el) return;
    function update() {
      const rect = body.current?.getBoundingClientRect();
      if (rect && progress.current) {
        progress.current.style.transform = "scaleX(" + readingProgress(rect.top, rect.bottom, window.innerHeight) + ")";
      }
    }
    const resize = new ResizeObserver(update);
    resize.observe(el);
    document.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    update();
    return () => {
      resize.disconnect();
      document.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2200);
    return () => clearTimeout(timer);
  }, [message]);

  function bookmark() {
    try {
      if (saved) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, "1");
      window.dispatchEvent(new Event("reading-bookmark"));
      setMessage(saved ? "Bookmark removed" : "Saved on this device");
    } catch { setMessage("Couldn’t save on this device"); }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch { window.prompt("Copy article link", url); }
  }

  function tools(id: string) {
    return (
      <div className="reading-tools" onKeyDown={(event) => { if (event.key === "Escape") setOpen(""); }}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(""); }}>
        <button type="button" aria-pressed={saved} onClick={bookmark}>
          <Bookmark size={16} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}
        </button>
        <button type="button" aria-label="Text size" aria-expanded={open === id} onClick={() => setOpen(open === id ? "" : id)}>Aa</button>
        {open === id && (
          <div className="reading-size" role="group" aria-label="Text size">
            <button type="button" aria-label="Smaller" disabled={size === 13} onClick={() => setSize(articleSize(size - 1))}><Minus size={15} /></button>
            <button type="button" aria-label="Reset text size" onClick={() => setSize(15)}>{size}px</button>
            <button type="button" aria-label="Larger" disabled={size === 23} onClick={() => setSize(articleSize(size + 1))}><Plus size={15} /></button>
          </div>
        )}
        <button type="button" aria-label="Copy link" title="Copy link" onClick={copy}>
          {message === "Link copied" ? <Check size={16} /> : <Link2 size={16} />}
        </button>
      </div>
    );
  }

  return (
    <div className="reading-grid" style={{ "--article-size": size + "px" } as CSSProperties}>
      <div className="reading-progress" aria-hidden ref={progress} />
      {message && <span className="reading-message" role="status">{message}</span>}
      <main className="reading-main">
        <details className="reading-mobile">
          <summary><List size={17} />{entries.length ? "Outline" : "Reading tools"}<ChevronDown size={16} /></summary>
          <TableOfContents entries={entries} />
          {tools("mobile")}
        </details>
        <div ref={body} data-reading-body>{children}</div>
        <div className="reading-end">{byline}{tools("end")}</div>
        {closing}
      </main>
      <aside className="reading-rail" aria-label="Article tools" data-lenis-prevent>
        <div className="reading-desktop">
          {entries.length > 0 && <p className="reading-label"><List size={17} />Outline</p>}
          <TableOfContents entries={entries} />
          {tools("rail")}
        </div>
        {download}
      </aside>
    </div>
  );
}
