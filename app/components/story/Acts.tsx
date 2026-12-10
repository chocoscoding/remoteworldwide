// The sales story's acts, for /land-this-role and the home page (sales plan, 2026-12-09).
//
// `animated` acts scroll-tell (ProblemStory inks the paragraph in, Journey pins the steps); the
// still ones are plain server markup with no motion JavaScript, for the home page, which has to
// stay light. Each act ends with the call to action the page passes in.

import type { ReactNode } from "react";
import { Sparkle } from "lucide-react";
import { cn } from "@/lib/utils";
import Eyebrow from "@/app/components/marketing/Eyebrow";
import ProblemStory from "@/app/components/waitlist/ProblemStory";
import LiveBoard from "@/app/components/waitlist/LiveBoard";
import type { BoardJob } from "@/app/components/waitlist/JourneyVisuals";
import { METHOD_HEADING, METHOD_STEPS, METHOD_SUB, PROBLEM_AFTER, PROBLEM_LINES, REFERRAL_LINE } from "./copy";
import { MethodJourney } from "./StoryCta";

export const H2 = "mt-4 text-balance text-[2rem] font-extrabold leading-[1.08] tracking-tight sm:text-4xl md:text-5xl";

const PROBLEM_TEXT = "mt-6 text-[1.2rem] leading-[1.2] tracking-tight text-primary sm:text-[2rem] lg:text-[2.42rem] lg:leading-[1.25]";

/** Act one: the problem. `fontClassName` is the page's variable Manrope, for the stress words. */
export function ProblemAct({ animated = false, cta, fontClassName }: { animated?: boolean; cta: ReactNode; fontClassName?: string }) {
  const after = (
    <div className="mt-10 flex flex-col gap-5 border-t border-primary/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-lg font-bold md:text-xl">{PROBLEM_AFTER}</p>
      {cta}
    </div>
  );
  return (
    <section className="mx-auto max-w-[1100px] px-4 pt-20 md:pt-28" aria-label="The problem">
      {animated ? (
        <ProblemStory
          lines={PROBLEM_LINES}
          before={<Eyebrow>The problem</Eyebrow>}
          after={after}
          className={cn(fontClassName, PROBLEM_TEXT)}
        />
      ) : (
        <>
          <p className={cn("isolate text-balance font-medium", PROBLEM_TEXT)}>
            {PROBLEM_LINES.map((line, i) => {
              const words = line.text.split(" ").map((raw, j) => {
                const stress = /^\*.+\*[.,;:!?]*$/.test(raw);
                const word = stress ? raw.replace(/\*/g, "") : raw;
                return (
                  <span key={j} className={stress ? "font-bold" : undefined}>
                    {word}{" "}
                  </span>
                );
              });
              return line.mark ? (
                <span key={i} className="bg-secondary box-decoration-clone px-0.5">
                  {words}
                </span>
              ) : (
                <span key={i}>{words}</span>
              );
            })}
          </p>
          {after}
        </>
      )}
    </section>
  );
}

/** Act two: the method. Animated, it is the pinned Journey; still, three numbered steps. */
export function MethodAct({
  animated = false,
  jobs,
  role,
  cta,
  closing,
}: {
  animated?: boolean;
  jobs: BoardJob[];
  role: string;
  /** Under the steps. */
  cta: ReactNode;
  /** Animated only: the story's last beat, in place of the referral box. */
  closing?: ReactNode;
}) {
  const referral = (
    <div className="rounded-[28px] border border-primary/10 bg-white p-8 sm:p-10">
      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-primary/55">
        <Sparkle className="h-3.5 w-3.5 fill-primary" aria-hidden />
        Ultra
      </p>
      <p className="mt-3 text-balance text-2xl font-extrabold tracking-tight md:text-3xl">{REFERRAL_LINE}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">{cta}</div>
    </div>
  );
  if (animated) {
    // Its calls to action are StoryCta's (signup, then on to the job or the dashboard).
    return <MethodJourney jobs={jobs} role={role} closing={closing ?? referral} />;
  }
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-24 md:pt-32" aria-labelledby="method-heading">
      <div className="mx-auto mb-10 max-w-[720px] text-center md:mb-14">
        <Eyebrow>The method</Eyebrow>
        <h2 id="method-heading" className={H2}>
          {METHOD_HEADING}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-primary/70">{METHOD_SUB}</p>
      </div>
      <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
        {METHOD_STEPS.map((step, i) => (
          <li key={step.key} className="rounded-[22px] border border-primary/10 bg-white p-6 md:p-7">
            <span
              className="grid h-11 w-11 place-content-center rounded-[12px] bg-secondary text-sm font-extrabold tabular-nums text-primary"
              aria-hidden>
              0{i + 1}
            </span>
            <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.14em] text-primary/45">{step.short}</p>
            <h3 className="mt-1.5 text-xl font-extrabold tracking-tight">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-primary/70">{step.body}</p>
          </li>
        ))}
      </ol>
      <p className="mx-auto mt-8 max-w-[640px] text-center text-base font-semibold text-primary">{REFERRAL_LINE}</p>
      <div className="mt-8 flex justify-center">{cta}</div>
    </section>
  );
}

/** Act three: the proof. The live count and the live board, both read from the board itself. */
export function ProofAct({ count, jobs, cta }: { count: number | null; jobs: BoardJob[]; cta: ReactNode }) {
  return (
    <LiveBoard
      count={count}
      jobs={jobs}
      eyebrow="Live right now"
      heading="Real remote roles, and the tools to land them."
      body="Every listing is a vetted remote role, read live from the board. The resume, cover letter, autofill and interview tools work on every one of them."
      cta={cta}
    />
  );
}

/** The ask, on ink: the page's last word. */
export function AskAct({ heading, sub, children }: { heading: ReactNode; sub?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-24 md:py-32" aria-label="Get started">
      <div className="relative overflow-hidden rounded-[28px] bg-primary px-5 py-14 text-center text-white sm:px-6 md:px-12 md:py-20">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(225,240,115,0.12)_1px,transparent_1px)] bg-[length:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          aria-hidden
        />
        <Sparkle className="absolute left-8 top-8 hidden h-10 w-10 fill-secondary text-secondary md:block" aria-hidden />
        <Sparkle className="absolute bottom-10 right-10 hidden h-6 w-6 fill-secondary text-secondary md:block" aria-hidden />
        <div className="relative">
          <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-5xl">{heading}</h2>
          {sub ? <p className="mx-auto mt-4 max-w-[520px] text-white/75">{sub}</p> : null}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** The board as the story's rails want it, from fetchLatestJobs rows. */
export function boardJobs(
  rows: { title: string; company?: { name?: string | null; logo?: string | null } | null; region: string[] }[],
): BoardJob[] {
  return rows.map((job) => ({
    title: job.title,
    company: job.company?.name ?? "A remote team",
    logo: job.company?.logo || null,
    region: job.region.length > 0 ? job.region[0] : "Anywhere in the world",
  }));
}
