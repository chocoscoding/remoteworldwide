"use client";

// "Add from my work" under Experience and Projects: puts an entry already written on the My work page
// into the resume being edited. Loaded on the first press, so opening the editor asks for nothing.

import { useState } from "react";
import { Hammer, Loader2 } from "lucide-react";
import Link from "@/app/components/navigation/HoverPrefetchLink";
import { apiGet } from "@/app/lib/api/client";
import { apiMessage } from "@/app/lib/api/core";
import type { WorkEntry, WorkPage } from "@/app/lib/work/records";

/** `id` is the resume entry's id, the one the server uses for the same work, so adding it twice replaces it. */
export type AddedWork = Omit<WorkEntry, "as" | "at">;

export default function AddFromWork({ as, onAdd }: { as: WorkEntry["as"]; onAdd: (work: AddedWork) => void }) {
  const [rows, setRows] = useState<(WorkEntry & { name: string; workId: string })[]>();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (open) return setOpen(false);
    setBusy(true);
    setError("");
    try {
      const { work } = await apiGet<WorkPage>("/api/agent/work");
      // The newest wording of each project, and only the kind this section holds.
      setRows(work.flatMap((w) => {
        const entry = w.entries.filter((e) => e.as === as).at(-1);
        return entry ? [{ ...entry, name: w.name, workId: w._id }] : [];
      }));
      setOpen(true);
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      <button type="button" onClick={() => void toggle()} disabled={busy} aria-expanded={open}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-[#f0f0ea]">
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Hammer size={14} />}
        Add from my work
      </button>
      {error && <p role="alert" className="px-2 text-xs text-[#b23c26]">{error}</p>}
      {open && rows && (
        <ul className="mt-1 divide-y divide-black/10 rounded-[10px] border border-black/10 bg-white">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" className="block w-full cursor-pointer px-3 py-2.5 text-left transition-colors hover:bg-[#fafaf5]"
                onClick={() => {
                  onAdd({ id: `work-${row.workId}`, title: row.title, organisation: row.organisation, dates: row.dates, link: row.link, bullets: row.bullets });
                  setOpen(false);
                }}>
                <span className="block truncate text-[13px] font-bold">{row.name}</span>
                <span className="line-clamp-1 text-xs text-black/60">{row.bullets[0]}</span>
              </button>
            </li>
          ))}
          <li>
            <Link href="/dashboard/work" className="block px-3 py-2.5 text-[13px] font-semibold underline underline-offset-4">
              {rows.length ? "Open My work" : "Write one on My work"}
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
