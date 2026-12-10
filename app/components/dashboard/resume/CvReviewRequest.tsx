"use client";

import { useEffect, useState } from "react";
import { UserCheck } from "lucide-react";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { BUTTON_OUTLINE, BUTTON_SOLID, CARD, INPUT } from "@/app/components/dashboard/settings/settings-ui";
import { SERVICE_REQUEST_NOTE_MAX, type ServiceRequestItem } from "@/app/lib/sales/types";
import { cn } from "@/lib/utils";

const SENT = "Theo will email you within 48 hours.";

/**
 * Ultra's human CV review, on the resume screen's landing (POST /api/service-requests, kind
 * "cv_review"): pick which resume, add an optional note, send. Shows nothing below Ultra. One open
 * request at a time, so a request already waiting shows as sent.
 */
export default function CvReviewRequest({ documents }: { documents: { id: string; label: string }[] }) {
  const [ultra, setUltra] = useState(false);
  const [sent, setSent] = useState(false);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [resumeId, setResumeId] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiGet<{ tier: string }>("/api/billing/credits", controller.signal).then(
      ({ tier }) => {
        if (tier !== "ultra") return;
        setUltra(true);
        apiGet<ServiceRequestItem[]>("/api/service-requests", controller.signal).then(
          (mine) => setSent(mine.some((r) => r.kind === "cv_review" && r.status === "open")),
          () => undefined,
        );
      },
      () => undefined,
    );
    return () => controller.abort();
  }, []);

  if (!ultra) return null;

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      await apiPost("/api/service-requests", { kind: "cv_review", note: note.trim() || null, resumeId: resumeId || null });
      setSent(true);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That didn't go through. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={cn(CARD, "mx-auto mt-4 w-full max-w-3xl px-4 py-3")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs text-black/60">
          <UserCheck className="h-4 w-4 flex-none text-primary" aria-hidden />
          {sent ? <span className="font-semibold text-primary">Review requested. {SENT}</span> : <span>Your monthly human CV review, back within 48 hours.</span>}
        </p>
        {!sent && !open ? (
          <button type="button" className={BUTTON_OUTLINE} onClick={() => setOpen(true)}>
            Request my CV review
          </button>
        ) : null}
      </div>
      {open && !sent ? (
        <div className="mt-3 flex flex-col gap-2 border-t border-black/8 pt-3">
          {documents.length > 0 ? (
            <select className={INPUT} value={resumeId} onChange={(e) => setResumeId(e.target.value)} aria-label="Which resume">
              <option value="">Which resume? (optional)</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label || "Untitled resume"}
                </option>
              ))}
            </select>
          ) : null}
          <textarea
            className={cn(INPUT, "min-h-[72px] resize-y")}
            value={note}
            maxLength={SERVICE_REQUEST_NOTE_MAX}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything to focus on? The role you're aiming for, a section you're unsure about (optional)"
          />
          {error ? <p className="text-xs text-[#b23c26]">{error}</p> : null}
          <div className="flex items-center gap-2">
            <button type="button" className={BUTTON_SOLID} onClick={send} disabled={sending}>
              {sending ? "Sending..." : "Send request"}
            </button>
            <button type="button" className="text-xs font-semibold text-black/50 hover:text-primary" onClick={() => setOpen(false)} disabled={sending}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
