"use client";

// The second Apply (sales plan, 2026-12-09). A signed-out visitor who presses Apply on a second
// job in this tab is asked once whether they want better odds on it: "Show me how" goes to
// /land-this-role for the job, "Continue to application" opens the posting as the link would have.
//
// The jobs pressed are kept in sessionStorage (`rww:apply-jobs`, a JSON list of ids); the popup
// shows when a press adds a NEW id that makes the list two or longer, and only once per tab
// (`rww:apply-nudge-shown`). Every other press, a signed-in or still-loading session, and a browser
// with storage off do nothing here, so the job page's own path (the extension prompt included)
// runs exactly as before.

import { useCallback, useState, type MouseEvent } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Check, X } from "lucide-react";

const JOBS_KEY = "rww:apply-jobs";
const SHOWN_KEY = "rww:apply-nudge-shown";

export type NudgeJob = { id: string; slug: string; applicationUrl: string; title: string; companyName: string };

/** Counted through /api/track/count; anything that fails is dropped, the visitor comes first. */
function countNudge(event: "shown" | "value" | "continue") {
  const body = JSON.stringify({ path: `/events/apply-nudge/${event}` });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.("/api/track/count", blob)) return;
    void fetch("/api/track/count", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body }).catch(() => {});
  } catch {
    /* Nothing to do. */
  }
}

/** Whether this press should show the popup; records the press either way. False whenever storage fails. */
function claimNudge(jobId: string): boolean {
  try {
    const raw = sessionStorage.getItem(JOBS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const ids = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
    if (ids.includes(jobId)) return false;
    ids.push(jobId);
    sessionStorage.setItem(JOBS_KEY, JSON.stringify(ids.slice(-50)));
    if (ids.length < 2 || sessionStorage.getItem(SHOWN_KEY)) return false;
    sessionStorage.setItem(SHOWN_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

const primary =
  "inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-[#e1f073] px-4 py-3 text-sm font-extrabold text-[#222325] br-bold-press";

const POINTS = [
  "A resume rewritten for this job",
  "A cover letter written for this job",
  "A referral to partner companies hiring on RemoteWorldwide (Ultra)",
];

/**
 * `onApplyClick` returns true when it took the press (the popup opened and the link's default was
 * stopped); the caller then skips its own handler for that click.
 */
export function useApplyNudge(job: NudgeJob, account: "loading" | "signed-in" | "signed-out") {
  const [open, setOpen] = useState(false);

  const onApplyClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>): boolean => {
      if (account !== "signed-out") return false;
      if (!claimNudge(job.id)) return false;
      event.preventDefault();
      setOpen(true);
      countNudge("shown");
      return true;
    },
    [account, job.id],
  );

  const continueToApplication = () => {
    countNudge("continue");
    window.open(job.applicationUrl, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  const dialog = (
    <ApplyNudgeDialog
      open={open}
      onOpenChange={setOpen}
      job={job}
      onValue={() => countNudge("value")}
      onContinue={continueToApplication}
    />
  );

  return { onApplyClick, dialog };
}

export function ApplyNudgeDialog({
  open,
  onOpenChange,
  job,
  onValue,
  onContinue,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: NudgeJob;
  onValue: () => void;
  onContinue: () => void;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#222325]/45 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl bg-white p-6 pt-8 br-bold duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <DialogPrimitive.Close className="absolute right-4 top-4 z-10 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-white text-[#222325] br-shadow-press">
            <X className="h-3.5 w-3.5" strokeWidth={3} />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>

          <div className="pr-10">
            <DialogPrimitive.Title className="text-2xl font-bold leading-tight text-primary">Increase your chances of getting this job</DialogPrimitive.Title>
            <p className="mt-1.5 truncate text-xs font-medium text-black/55">
              {job.title}
              {job.companyName ? ` at ${job.companyName}` : ""}
            </p>
          </div>

          <DialogPrimitive.Description asChild>
            <ul className="mt-5 grid gap-3 text-sm text-primary">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-px grid h-5 w-5 flex-none place-content-center rounded-full border border-[#222325] bg-[#e1f073]">
                    <Check className="h-3 w-3 text-[#222325]" strokeWidth={3.5} />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </DialogPrimitive.Description>

          <div className="mt-6 grid gap-2.5">
            <Link href={`/land-this-role?job=${encodeURIComponent(job.slug)}`} className={primary} onClick={onValue}>
              Show me how
            </Link>
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 py-1.5 text-sm font-semibold text-black/60 underline-offset-4 hover:text-[#222325] hover:underline">
              <ArrowRight className="h-4 w-4" aria-hidden />
              Continue to application
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
