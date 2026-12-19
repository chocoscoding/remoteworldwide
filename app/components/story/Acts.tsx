import type { ReactNode } from "react";
import { Sparkle } from "lucide-react";
import LiveBoard from "@/app/components/waitlist/LiveBoard";
import type { BoardJob } from "@/app/components/waitlist/JourneyVisuals";
import { REFERRAL_LINE } from "./copy";
import { MethodJourney } from "./StoryCta";

export const H2 = "text-balance text-[1.75rem] font-extrabold leading-[1.08] tracking-tight sm:text-4xl md:text-5xl";

export function MethodAct({ jobs, role, cta }: { jobs: BoardJob[]; role: string; cta: ReactNode }) {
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
  return <MethodJourney jobs={jobs} role={role} closing={referral} />;
}

/** Act three: the proof. The live count and the live board, both read from the board itself. */
export function ProofAct({ count, jobs }: { count: number | null; jobs: BoardJob[] }) {
  return (
    <LiveBoard
      count={count}
      jobs={jobs}
      heading="Real remote roles, and the tools to land them."
      body="Every listing is a vetted remote role, read live from the board. The resume, cover letter, autofill and interview tools work on every one of them."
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
