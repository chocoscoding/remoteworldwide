"use client";
import { useState } from "react";
import type { VaultDoc } from "@/app/lib/dashboard/types";
import { apiGet } from "@/app/lib/api/client";
import { listResumeDocuments, resumeContentToText } from "@/app/lib/resume/api";
import { getIngestedResume, prepareResumeForDoc } from "@/app/lib/ats/api";

type Choice = { id: string; label: string; date: number; read: () => Promise<string> };

// Read the user's own library on demand. A check edits an in-memory copy.
export default function SavedResumePicker({ onPick }: { onPick: (text: string) => void }) {
  const [items, setItems] = useState<Choice[]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function open() {
    setLoading(true);
    setError("");
    try {
      const [built, vault] = await Promise.allSettled([listResumeDocuments(), apiGet<VaultDoc[]>("/api/documents")]);
      const choices: Choice[] = [];
      if (built.status === "fulfilled")
        for (const doc of built.value) {
          choices.push({
            id: "built-" + doc.id,
            label: doc.label || "Untitled resume",
            date: new Date(doc.updatedAt).getTime(),
            read: async () => resumeContentToText(doc.content),
          });
        }
      if (vault.status === "fulfilled")
        for (const doc of vault.value.filter((d) => d.kind === "resume" && !d.archived)) {
          choices.push({
            id: "file-" + doc.id,
            label: doc.name + " (upload)",
            date: doc.addedAt,
            read: async () => {
              const prepared = await prepareResumeForDoc(doc.id);
              const detail = await getIngestedResume(prepared.resumeId);
              if (!detail.content) throw Error();
              return resumeContentToText(detail.content);
            },
          });
        }
      setItems(choices.length ? choices.sort((a, b) => b.date - a.date) : undefined);
      if (built.status === "rejected" || vault.status === "rejected")
        setError("Some resumes could not load. Retry or upload a file.");
      else if (!choices.length) setError("No saved resumes yet. Upload one or paste the text.");
    } catch {
      setError("Your library is unavailable. Try again.");
    } finally {
      setLoading(false);
    }
  }
  async function select(item: Choice) {
    setLoading(true);
    setError("");
    try {
      const text = await item.read();
      if (!text.trim()) throw Error();
      onPick(text);
    } catch {
      setError("This resume couldn’t be read. Choose another one or paste the text.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="text-sm">
      <button className="font-bold underline py-2" type="button" disabled={loading} onClick={() => void open()}>
        {loading ? "Loading…" : items ? "Refresh saved resumes" : "Choose a saved resume"}
      </button>
      {items && (
        <select
          aria-label="Saved resumes"
          className="w-full rounded-lg border p-2"
          value=""
          disabled={loading}
          onChange={(e) => {
            const found = items.find((i) => i.id === e.target.value);
            if (found) void select(found);
          }}
        >
          <option disabled value="">
            Select a resume
          </option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label} · {new Date(i.date).toLocaleDateString()}
            </option>
          ))}
        </select>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
