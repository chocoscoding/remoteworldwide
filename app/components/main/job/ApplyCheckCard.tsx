"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, X } from "lucide-react";
import {
  APPLY_CHECK_EVENT,
  NOT_FOR_ME_REASONS,
  noteAnswered,
  noteApply,
  noteClosed,
  settleApplyCheck,
  type ApplyCheckAnswer,
  type ApplyCheckEntry,
  type NotForMeReason,
} from "@/app/lib/jobs/applyCheck";
import { trackApplied } from "@/app/lib/jobs/applyCheckActions";
import { qk } from "@/app/lib/query/keys";
import { flush, track } from "@/app/lib/tracking/tracker";

type Step = "ask" | "saving" | "added" | "not-yet" | "why" | "thanks";

/** How long the last word stays up before the card leaves by itself. */
const LEAVE_MS = 7000;

const choice =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#222325]/25 bg-white px-3.5 text-sm font-bold text-[#222325] outline-none hover:border-[#222325] focus-visible:ring-2 focus-visible:ring-[#222325] focus-visible:ring-offset-2 disabled:cursor-default disabled:opacity-60";
const link = "inline-flex items-center gap-1 text-sm font-bold text-[#222325] underline underline-offset-4";

export default function ApplyCheckCard({ entry, user, onDone }: { entry: ApplyCheckEntry; user: string; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("ask");
  const [failed, setFailed] = useState(false);
  const leave = useRef(onDone);
  useEffect(() => {
    leave.current = onDone;
  });

  const say = (answer: ApplyCheckAnswer, reason?: NotForMeReason) => {
    track("custom", APPLY_CHECK_EVENT, { answer, job: entry.title, ...(reason ? { reason } : {}) });
    flush();
  };

  useEffect(() => {
    if (step !== "added" && step !== "not-yet" && step !== "thanks") return;
    const timer = window.setTimeout(() => leave.current(), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [step]);

  const yes = async () => {
    setStep("saving");
    setFailed(false);
    try {
      await trackApplied(entry);
    } catch {
      setFailed(true);
      setStep("ask");
      return;
    }
    settleApplyCheck(entry.jobId);
    noteAnswered();
    say("yes");
    void queryClient.invalidateQueries({ queryKey: qk.activity.all });
    setStep("added");
  };

  const notYet = () => {
    noteAnswered();
    say("not-yet");
    setStep("not-yet");
  };

  const notForMe = () => {
    settleApplyCheck(entry.jobId);
    noteAnswered();
    say("not-for-me");
    setStep("why");
  };

  const close = () => {
    // Closing the question is no answer; closing what comes after one is just closing it.
    if (step === "ask") {
      noteClosed();
      say("closed");
    }
    onDone();
  };

  return (
    <aside
      aria-label="Did you apply?"
      data-track-region="Did you apply?"
      onKeyDown={(event) => {
        if (event.key === "Escape" && step !== "saving") close();
      }}
      // Above the job page's Apply bar on a phone, which is stuck to the bottom of the screen.
      className="fixed inset-x-4 bottom-[calc(96px+env(safe-area-inset-bottom))] z-40 rounded-2xl bg-white p-5 text-[#222325] br-bold motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in-0 motion-safe:duration-300 md:inset-x-auto md:bottom-6 md:right-6 md:w-[360px]">
      <button
        type="button"
        onClick={close}
        disabled={step === "saving"}
        className="absolute right-3 top-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-white text-[#222325] hover:bg-black/5">
        <X className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        <span className="sr-only">Close</span>
      </button>

      <div aria-live="polite" className="pr-8">
        {step === "ask" || step === "saving" ? (
          <>
            <h2 className="text-lg font-extrabold leading-tight">Did you apply?</h2>
            <p className="mt-1 line-clamp-2 text-sm text-black/65">
              {entry.title} at {entry.company}
            </p>
          </>
        ) : step === "added" ? (
          <p className="flex items-center gap-2.5 text-sm font-bold">
            <span className="grid h-6 w-6 flex-none place-content-center rounded-full border border-[#222325] bg-[#e1f073]">
              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
            </span>
            Added to your tracker.
          </p>
        ) : step === "why" ? (
          <h2 className="text-lg font-extrabold leading-tight">What was wrong with it?</h2>
        ) : (
          <p className="text-sm font-bold">{step === "not-yet" ? "No rush. The application is still here:" : "Thanks for telling us."}</p>
        )}
      </div>

      {step === "ask" || step === "saving" ? (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void yes()}
              disabled={step === "saving"}
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-lg bg-[#e1f073] px-4 text-sm font-extrabold text-[#222325] br-shadow-press disabled:cursor-default disabled:opacity-70">
              {step === "saving" ? "Adding…" : "Yes"}
            </button>
            <button type="button" onClick={notYet} disabled={step === "saving"} className={choice}>
              Not yet
            </button>
            <button type="button" onClick={notForMe} disabled={step === "saving"} className={choice}>
              Not for me
            </button>
          </div>
          {failed ? (
            <p role="alert" className="mt-3 text-xs font-semibold text-[#b23c26]">
              That didn&apos;t save. Try again.
            </p>
          ) : null}
        </>
      ) : step === "added" ? (
        <Link href="/dashboard/tracker" className={`mt-3 ${link}`} onClick={onDone}>
          Open your tracker
        </Link>
      ) : step === "not-yet" ? (
        <a
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-3 ${link}`}
          onClick={() => {
            noteApply(entry, user);
            onDone();
          }}>
          Open the application
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
      ) : step === "why" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {NOT_FOR_ME_REASONS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={choice}
              onClick={() => {
                say("reason", key);
                setStep("thanks");
              }}>
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
