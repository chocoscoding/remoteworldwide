"use client";

import { useId, type FC } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConsistencyFlag, ConsistencySection, ConsistencySource, PrepSessionMode } from "@/app/lib/voice/types";
import TimestampChip from "../delivery/TimestampChip";
import { listOf } from "./reportScales";
import { SECTION_FAILURE_TEXT, SectionArrival, type SectionsPoll } from "./SectionStates";

/**
 * Overall's "Does your story add up?": each place an answer disagreed with the candidate's
 * resume, profile, what they sent on the application, or the job posting. Both sides are
 * quoted as written, so a flag can be checked at a glance. A session analysed before the
 * check existed has no section and shows nothing here.
 */
export interface ConsistencyCheckProps {
  section: ConsistencySection | undefined;
  mode?: PrepSessionMode;
  poll?: SectionsPoll;
}

const TITLE = "Does your story add up?";

/** Who "says" each side of a flag. */
export const SOURCE_LABEL: Record<ConsistencySource, { says: string; name: string }> = {
  resume: { says: "Your resume says", name: "your resume" },
  application: { says: "Your application says", name: "your application" },
  profile: { says: "Your profile says", name: "your profile" },
  posting: { says: "The job says", name: "the job posting" },
};

const NOTE = "text-sm leading-relaxed text-black/60";
const LABEL = "text-[11px] font-extrabold uppercase tracking-[0.08em]";

const ConsistencyCheck: FC<ConsistencyCheckProps> = ({ section, mode, poll }) => {
  const headingId = useId();
  if (!section) return null;
  const ready = section.status === "ready";
  const flagged = ready && section.flags.length > 0;
  const checkedNames = ready ? listOf(section.checked.map((s) => SOURCE_LABEL[s].name)) : "";

  return (
    <section aria-labelledby={headingId} className={cn("rounded-[14px] border bg-white p-4", flagged ? "border-[#b8321f]/40" : "border-black/[0.16]")}>
      <SectionArrival title={TITLE} status={section.status} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="flex items-center gap-2 text-[15px] font-extrabold text-[#222325]">
          {flagged ? (
            <AlertTriangle aria-hidden className="h-4 w-4 flex-none text-[#b8321f]" />
          ) : ready && section.checked.length > 0 ? (
            <CheckCircle2 aria-hidden className="h-4 w-4 flex-none text-[#222325]" />
          ) : null}
          {TITLE}
        </h2>
        {flagged && (
          <span className="rounded-full bg-[#ffe1dc] px-2.5 py-0.5 text-xs font-bold text-[#b8321f]">
            {section.flags.length} {section.flags.length === 1 ? "mismatch" : "mismatches"}
          </span>
        )}
      </div>

      {section.status === "pending" ? (
        poll?.stalled ? (
          <div className="mt-2">
            <p className={NOTE}>Still checking. This is taking much longer than it should, so the page has stopped checking on its own.</p>
            <button
              type="button"
              onClick={poll.onCheckAgain}
              className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-bold text-[#222325] hover:border-[#222325]">
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
              Check again
            </button>
          </div>
        ) : (
          <p className={cn(NOTE, "mt-2 flex items-start gap-2")}>
            <Loader2 aria-hidden className="mt-[3px] h-3.5 w-3.5 flex-none text-black/40 motion-safe:animate-spin" />
            <span>Checking your answers against your resume, your application and the job. It appears here by itself when it&apos;s done.</span>
          </p>
        )
      ) : section.status === "unavailable" ? (
        <p className={cn(NOTE, "mt-2")}>
          Not available for this session. {SECTION_FAILURE_TEXT[section.failure ?? "model-unavailable"]} The rest of your report is unaffected.
        </p>
      ) : section.checked.length === 0 ? (
        <p className={cn(NOTE, "mt-2")}>
          Nothing to check against. Add your resume and the job to this track, and the next session checks every answer against them.
        </p>
      ) : !flagged ? (
        <p className={cn(NOTE, "mt-2")}>Nothing you said contradicts {checkedNames}. Your story held up.</p>
      ) : (
        <>
          <p className={cn(NOTE, "mt-1")}>
            An interviewer who has read {checkedNames} would notice these. Fix them before the real one.
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {section.flags.map((flag) => (
              <FlagRow key={flag.id} flag={flag} typed={mode === "text"} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
};

export default ConsistencyCheck;

const FlagRow: FC<{ flag: ConsistencyFlag; typed: boolean }> = ({ flag, typed }) => (
  <li className="flex flex-col gap-2 border-t border-black/10 pt-3 first:border-t-0 first:pt-0">
    {flag.question && <p className="text-xs font-bold text-[#5f6062]">{flag.question}</p>}
    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-1 rounded-[10px] border border-[#b8321f]/30 bg-[#fff4f1] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={cn(LABEL, "text-[#b8321f]")}>{typed ? "You wrote" : "You said"}</span>
          {flag.atMs !== undefined && <TimestampChip atMs={flag.atMs} endMs={flag.endMs} />}
        </div>
        <p className="text-[13px] italic leading-relaxed text-[#44453f]">“{flag.quote}”</p>
      </div>
      <div className="flex min-w-0 flex-col gap-1 rounded-[10px] border border-black/20 bg-white px-3 py-2.5">
        <span className={cn(LABEL, "text-[#5f6062]")}>{SOURCE_LABEL[flag.source].says}</span>
        <p className="text-[13px] leading-relaxed text-[#44453f]">“{flag.record}”</p>
      </div>
    </div>
    <p className="text-[13px] leading-relaxed text-[#222325]">{flag.note}</p>
    <div className="rounded-[10px] border border-[#222325] bg-[#f4f9c9] px-3 py-2.5 text-[#222325]">
      <span className={LABEL}>Say it so it matches</span>
      <p className="mt-0.5 text-[13px] font-semibold leading-relaxed">{flag.fix}</p>
    </div>
  </li>
);
