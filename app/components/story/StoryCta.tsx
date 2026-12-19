"use client";

// The sales story's calls to action, and the one job /land-this-role is about.
//
// Signed out, every call goes to signup and on to `next`; signed in, straight to `next`. `next` is
// the dashboard, or on /land-this-role with `?job=<slug>`, that job's page. The page itself stays a
// static, cached server page: the job is read from the address and fetched in the browser
// (LandJobProvider), and until it arrives the generic copy shows.

import { createContext, useContext, useEffect, useState, type FC, type ReactNode } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { JOIN_LOOKS } from "@/app/components/waitlist/JoinLink";
import Journey from "@/app/components/waitlist/Journey";
import type { BoardJob } from "@/app/components/waitlist/JourneyVisuals";
import { signupWithNext } from "@/app/lib/next-url";
import { METHOD_HEADING, METHOD_STEPS, METHOD_SUB } from "./copy";

export type LandJob = { slug: string; title: string; company: string };

const LandJobContext = createContext<LandJob | null>(null);

/** The job from `?job=<slug>`, title and company read from the public job API; null without one. */
export const useLandJob = () => useContext(LandJobContext);

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,300}$/;

export const LandJobProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [job, setJob] = useState<LandJob | null>(null);
  useEffect(() => {
    let slug: string | null = null;
    try {
      slug = new URLSearchParams(window.location.search).get("job");
    } catch {
      return;
    }
    if (!slug || !SLUG.test(slug)) return;
    const controller = new AbortController();
    fetch(`/api/jobs/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: unknown) => {
        const raw = (body && typeof body === "object" && "data" in body ? (body as { data: unknown }).data : body) as {
          slug?: unknown;
          title?: unknown;
          company?: { name?: unknown } | null;
        } | null;
        if (!raw || typeof raw.title !== "string" || !raw.title.trim()) return;
        setJob({
          slug: typeof raw.slug === "string" && raw.slug ? raw.slug : (slug as string),
          title: raw.title.trim(),
          company: typeof raw.company?.name === "string" ? raw.company.name : "",
        });
      })
      .catch(() => {
        /* No job: the generic copy stays. */
      });
    return () => controller.abort();
  }, []);
  return <LandJobContext.Provider value={job}>{children}</LandJobContext.Provider>;
};

const BASE =
  "group inline-flex items-center justify-center gap-2 transition-[transform,box-shadow,text-decoration-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

/** "Create my free account", to signup and on to the job (or the dashboard). */
export const StoryCta: FC<{ look?: keyof typeof JOIN_LOOKS; className?: string; children?: ReactNode }> = ({ look = "ink", className, children }) => {
  const { status } = useSession();
  const job = useLandJob();
  const next = job ? `/jobs/${job.slug}` : "/dashboard";
  const signedIn = status === "authenticated";
  return (
    <Link href={signedIn ? next : signupWithNext(next)} className={cn(BASE, JOIN_LOOKS[look], className)}>
      {signedIn ? (job ? "Back to the job" : "Open dashboard") : (children ?? "Create my free account")}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
};

/** The hero's headline: about the job when there is one. */
export const LandHeadline: FC = () => {
  const job = useLandJob();
  return <>{job ? "Prepare for this role" : "Get your application ready"}</>;
};

/** The hero's one line under the headline. */
export const LandSub: FC = () => {
  const job = useLandJob();
  if (!job) {
    return <>Match your resume to each job, apply with a resume and cover letter written for it, and rehearse the interview out loud.</>;
  }
  return (
    <>
      <strong className="font-bold text-primary">
        {job.title}
        {job.company ? ` at ${job.company}` : ""}
      </strong>
      {" "}· Check your fit, tailor your resume and practise for the interview.
    </>
  );
};

/** "Back to the job", when there is one. */
export const BackToJob: FC<{ className?: string }> = ({ className }) => {
  const job = useLandJob();
  if (!job) return null;
  return (
    <Link
      href={`/jobs/${job.slug}`}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-primary underline decoration-secondary2 decoration-2 underline-offset-4 hover:decoration-primary",
        className,
      )}>
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Back to the job
    </Link>
  );
};

/** The pinned method, with this page's calls to action. */
export const MethodJourney: FC<{ jobs: BoardJob[]; role: string; closing?: ReactNode }> = ({ jobs, role, closing }) => (
  <Journey
    jobs={jobs}
    role={role}
    steps={METHOD_STEPS}
    heading={METHOD_HEADING}
    sub={METHOD_SUB}
    ctaNote="Free to start · No card needed"
    cta={(look, label, className) => (
      <StoryCta look={look} className={className}>
        {label ?? (look === "text" ? "Start free" : undefined)}
      </StoryCta>
    )}
    closing={closing}
  />
);
