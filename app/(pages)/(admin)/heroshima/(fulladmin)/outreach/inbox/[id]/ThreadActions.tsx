"use client";

import { useEffect, useRef, useState, useTransition, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bold, Italic, Link2, List, ListOrdered, LoaderCircle } from "lucide-react";
import { markThreadRead, replyToThread, setThreadStatus } from "@/libs/mail-admin";
import type { ThreadStatus } from "@/app/lib/mail/types";
import { BTN, BTN_PRIMARY, ErrorBox, INPUT } from "@/app/components/mail/ui";
import ReplyText from "@/app/components/mail/content/ReplyText";
import { cn } from "@/lib/utils";

// The reply box and Done / Reopen. Marks the thread read once it is opened. The reply is written with
// a few marks (bold, italic, links, lists, app/lib/mail/replyMarks.ts) that the toolbar puts in, and
// the person gets it formatted; Preview shows it as they will read it.

const TOOL = "inline-flex h-7 w-7 items-center justify-center rounded border border-transparent text-gray-700 hover:border-gray-300 hover:bg-gray-50 hover:text-black";

const ThreadActions: FC<{ id: string; status: ThreadStatus; unread: boolean }> = ({ id, status, unread }) => {
  const router = useRouter();
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, start] = useTransition();

  useEffect(() => {
    if (unread) void markThreadRead(id).catch(() => undefined);
  }, [id, unread]);

  /** Puts `before` and `after` around the selection (or `fill` when nothing is selected), keeping it selected. */
  const wrap = (before: string, after: string, fill: string) => {
    const el = box.current;
    if (!el) return;
    const { selectionStart: from, selectionEnd: to } = el;
    const picked = text.slice(from, to) || fill;
    setText(text.slice(0, from) + before + picked + after + text.slice(to));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + before.length, from + before.length + picked.length);
    });
  };

  /** Starts every selected line (or the current one) with `mark`, for a list. */
  const listLines = (numbered: boolean) => {
    const el = box.current;
    if (!el) return;
    const from = text.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const end = text.indexOf("\n", el.selectionEnd);
    const to = end === -1 ? text.length : end;
    const lines = text.slice(from, to).split("\n");
    const marked = lines.map((line, i) => `${numbered ? `${i + 1}.` : "-"} ${line.replace(/^\s*(?:[-*•]|\d{1,3}[.)])\s+/, "")}`).join("\n");
    setText(text.slice(0, from) + marked + text.slice(to));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + marked.length, from + marked.length);
    });
  };

  const link = () => {
    const el = box.current;
    if (!el) return;
    const url = window.prompt("Link address", "https://");
    if (!url || !/^(https?:\/\/|mailto:)\S+$/i.test(url.trim())) return;
    wrap("[", `](${url.trim()})`, "link text");
  };

  const reply = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    start(async () => {
      setError(null);
      setNote(null);
      const res = await replyToThread(id, text);
      if (res.error) {
        setError(res.error);
        return;
      }
      setText("");
      setPreview(false);
      setNote("Sent.");
      router.refresh();
    });
  };

  const toggle = () =>
    start(async () => {
      setError(null);
      const res = await setThreadStatus(id, status === "open" ? "done" : "open");
      if (res.error) setError(res.error);
      else router.refresh();
    });

  return (
    <form onSubmit={reply} className="mt-2 flex flex-col gap-2 rounded-md border border-gray-300 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="mail-reply" className="text-xs font-semibold text-gray-600">
          Reply from the founder address
        </label>
        <div role="tablist" aria-label="Reply view" className="ml-auto flex rounded-md border border-gray-300 p-0.5 text-xs font-semibold">
          {(["Write", "Preview"] as const).map((tab) => {
            const on = (tab === "Preview") === preview;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setPreview(tab === "Preview")}
                className={cn("rounded px-2.5 py-1", on ? "bg-black text-white" : "text-gray-600 hover:text-black")}>
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {preview ? (
        <div className="min-h-[120px] rounded-md border border-gray-300 px-3 py-2">
          {text.trim() ? <ReplyText text={text} /> : <p className="text-sm text-gray-500">Nothing to preview yet.</p>}
        </div>
      ) : (
        <div className="rounded-md border border-gray-300 focus-within:border-black">
          <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5 border-b border-gray-200 px-1.5 py-1">
            <button type="button" className={TOOL} onClick={() => wrap("**", "**", "bold text")} aria-label="Bold" title="Bold (Ctrl+B)">
              <Bold className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden />
            </button>
            <button type="button" className={TOOL} onClick={() => wrap("_", "_", "italic text")} aria-label="Italic" title="Italic (Ctrl+I)">
              <Italic className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
            </button>
            <button type="button" className={TOOL} onClick={link} aria-label="Link" title="Link (Ctrl+K)">
              <Link2 className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
            </button>
            <span className="mx-1 h-4 w-px bg-gray-200" aria-hidden />
            <button type="button" className={TOOL} onClick={() => listLines(false)} aria-label="Bulleted list" title="Bulleted list">
              <List className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
            </button>
            <button type="button" className={TOOL} onClick={() => listLines(true)} aria-label="Numbered list" title="Numbered list">
              <ListOrdered className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
            </button>
          </div>
          <textarea
            ref={box}
            id="mail-reply"
            className={cn(INPUT, "min-h-[120px] rounded-none rounded-b-md border-0 focus:border-0")}
            value={text}
            maxLength={20_000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              const mod = e.metaKey || e.ctrlKey;
              if (!mod) return;
              const key = e.key.toLowerCase();
              if (key === "enter") {
                e.currentTarget.form?.requestSubmit();
                return;
              }
              const action = key === "b" ? () => wrap("**", "**", "bold text") : key === "i" ? () => wrap("_", "_", "italic text") : key === "k" ? link : null;
              if (!action) return;
              e.preventDefault();
              action();
            }}
          />
        </div>
      )}

      {error ? <ErrorBox>{error}</ErrorBox> : null}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy || !text.trim()} className={BTN_PRIMARY}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Send reply
        </button>
        {note ? <span className="text-xs text-[#5b6b12]">{note}</span> : null}
        <button type="button" onClick={toggle} disabled={busy} className={`${BTN} ml-auto`}>
          {status === "open" ? "Mark done" : "Reopen"}
        </button>
      </div>
    </form>
  );
};

export default ThreadActions;
