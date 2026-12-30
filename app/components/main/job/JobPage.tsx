"use client";
import { countJobEvent } from "@/app/lib/jobs/countJobEvent";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "@/app/(pages)/(general)/redesign.css";
import CompanyLogo from "@/app/components/main/CompanyLogo";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Calendar,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  ChevronUp,
  Columns3,
  FilePlus2,
  Gauge,
  House,
  Link2,
  ListPlus,
  Mail,
  MapPin,
  Target,
  Users,
} from "lucide-react";
import { toast } from "react-toastify";
import type { JobAndCompany } from "@/types/main";
import { useAuthModal } from "@/app/components/auth/AuthModalProvider";
import { promptSeen } from "@/app/lib/tracking/journey";
import BookmarkStatus from "../BookmarkStatus";
import AdSlot from "../AdSlot";
import { saveJob } from "@/app/lib/jobs/api";
import { apiMessage } from "@/app/lib/api/core";
import { atsScoreHref, coverLetterHref, findReferralHref, tailorResumeHref } from "@/app/lib/dashboard/contextParams";
import { createApplication, findDuplicateApplication, newClientId } from "@/app/lib/applications/api";
import { createApplySession, matchApplySession } from "@/app/lib/apply/sessions";
import { fromSavedJob } from "@/app/(pages)/(dashboard)/dashboard/apply/job";
import { isJobLive, canStillApply, expiredJobMessage } from "@/app/lib/jobs/jobLifetime";
import { jobFactChips, jobLocations, workArrangementLabel } from "@/app/lib/jobs/publicJobFacts";
import { qk } from "@/app/lib/query/keys";
import { useApplyWithExtension } from "./ApplyWithExtension";
import { useApplyNudge } from "./ApplyNudge";
import { noteApply } from "@/app/lib/jobs/applyCheck";
import { JobAlertSlideIn } from "./JobAlerts";
import PreviewScoreForm from "@/app/components/tools/PreviewScoreForm";
import styles from "./JobPage.module.css";
// The description is Quill HTML drawn with Quill's own classes (ql-editor, data-list bullets).
import "react-quill-new/dist/quill.core.css";

const actions = [
  { id: "apply", label: "Apply to job with AI", icon: Target, color: "#e1f073" },
  { id: "ats", label: "Check my fit", icon: Gauge, color: "#ffffff" },
  { id: "cover", label: "Cover letter", icon: Mail, color: "#fde3d8" },
  { id: "referrals", label: "Find referrals", icon: Users, color: "#e2ebf8" },
  { id: "resume", label: "Build a resume", icon: FilePlus2, color: "#fcf0c7" },
  { id: "tracker", label: "Add to application tracker", icon: ListPlus, color: "#ffffff" },
] as const;
type Action = (typeof actions)[number]["id"];
const toolDescriptions: Record<Exclude<Action, "ats">, string> = {
  apply: "Open this application with your profile and review your answers before submitting.",
  cover: "Draft a cover letter based on your experience and this job description.",
  referrals: "Look for people at this company who could introduce you to the hiring team.",
  resume: "Tailor your resume to the requirements in this listing.",
  tracker: "Save this role so you can track your application and follow up.",
};

export default function JobPage({ job, hasUserBookmarked }: { job: JobAndCompany; hasUserBookmarked?: boolean }) {
  const { status, data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const fitDialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);
  const busy = useRef(false);
  const pills = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const barAnchor = useRef<HTMLDivElement>(null);
  const [fadeLeft, setFadeLeft] = useState(false);
  const [fadeRight, setFadeRight] = useState(true);
  const [docked, setDocked] = useState(false);
  const live = isJobLive(job);
  const applyOpen = canStillApply(job);
  const company = job.company;
  const chips = jobFactChips(job.facts);
  const account = status === "loading" ? "loading" : status === "authenticated" ? "signed-in" : "signed-out";
  // "Did you apply?" is asked when they are back (ApplyCheck.tsx).
  const noteLeft = () => {
    if (account === "signed-out") return;
    noteApply({ jobId: job.id, title: job.title, company: company.name, url: job.applicationUrl }, session?.user?.id ?? null);
  };
  const { onApplyClick, dialog: applyDialog } = useApplyWithExtension(
    { id: job.id, applicationUrl: job.applicationUrl },
    { account, onSignIn: () => openAuthModal("login", undefined, "job-apply"), onLeave: noteLeft },
  );
  // A signed-out visitor's second job in this tab: asked once about better odds (ApplyNudge.tsx).
  const { onApplyClick: onApplyNudge, dialog: nudgeDialog } = useApplyNudge(
    { id: job.id, slug: job.slug, applicationUrl: job.applicationUrl, title: job.title, companyName: company.name },
    account,
  );

  useEffect(() => {
    const row = pills.current;
    if (!row) return;
    const update = () => {
      setFadeLeft(row.scrollLeft > 2);
      setFadeRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 2);
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [expanded]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (barAnchor.current && bar.current) {
          setDocked(barAnchor.current.getBoundingClientRect().top + bar.current.offsetHeight <= window.innerHeight);
        }
      });
    };
    const observer = new ResizeObserver(update);
    if (barAnchor.current?.parentElement) observer.observe(barAnchor.current.parentElement);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const key = `rww:job-seen:${job.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* Storage can be disabled. */
    }
    countJobEvent(job.id, "impression");
  }, [job.id]);

  // The tools' "Sign in to continue" buttons on a signed-out visit: a sign-in prompt seen.
  useEffect(() => {
    if (status === "unauthenticated" && applyOpen) promptSeen("job-fit");
  }, [status, applyOpen]);

  async function runAction(action: Action) {
    if (!applyOpen) return;
    if (status === "loading" || busy.current) return;
    if (status !== "authenticated") {
      openAuthModal("login", undefined, "job-fit");
      return;
    }
    if (session?.user?.deletionDueAt) {
      router.push("/account-deletion");
      return;
    }
    if (session?.user?.verified === false) {
      router.push("/verify-email");
      return;
    }
    busy.current = true;
    setPending(action);
    try {
      const saved = await saveJob({ platformJobId: job.id });
      queryClient.setQueryData(qk.savedJobs.detail(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: qk.savedJobs.lists() });
      const context = { savedJobId: saved.id, company: company.name, role: job.title };
      if (action === "resume") {
        router.push(tailorResumeHref(context, "jdqa"));
      } else if (action === "apply") {
        const existing = await matchApplySession(job.applicationUrl);
        const application =
          existing ?? (await createApplySession({ job: fromSavedJob(saved, "board"), clientId: newClientId("app") }));
        void queryClient.invalidateQueries({ queryKey: qk.apply.resumable() });
        router.push(`/dashboard/apply?session=${encodeURIComponent(application.id)}`);
      } else if (action === "tracker") {
        const duplicate = await findDuplicateApplication({ company: company.name, role: job.title, url: job.applicationUrl });
        if (!duplicate) {
          await createApplication({
            company: company.name,
            role: job.title,
            url: job.applicationUrl,
            savedJobId: saved.id,
            status: "saved",
            source: "internal",
            idempotencyKey: `board:${job.id}`,
          });
          await queryClient.invalidateQueries({ queryKey: qk.activity.all });
        }
        toast.success(duplicate ? "This job is already in your tracker" : "Added to your tracker");
        router.push("/dashboard/tracker");
      } else {
        const href = { ats: atsScoreHref, cover: coverLetterHref, referrals: findReferralHref }[action](context, "jdqa");
        router.push(action === "cover" ? `${href}&generate=now` : action === "referrals" ? `${href}&search=now` : href);
      }
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/jobs/${job.slug}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link. Copy the address from your browser.");
    }
  }

  const apply = (mobile = false) =>
    !applyOpen ? (
      mobile ? null : (
        <div className={styles.applyRow}>
          <Link href="/jobs" className={styles.apply}>
            Browse open jobs
            <ArrowUpRight size={17} />
          </Link>
        </div>
      )
    ) : (
      <div
        ref={mobile ? bar : undefined}
        className={mobile ? `${styles.mobileApply} ${docked ? styles.docked : ""}` : styles.applyRow}
      >
        <a
          href={job.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.apply}
          onClick={(event) => {
            countJobEvent(job.id, "apply-click");
            // The nudge first; when it shows, the extension prompt waits for another press.
            if (onApplyNudge(event)) return;
            onApplyClick(event);
            // Neither took the press, so the link opens the application.
            if (!event.defaultPrevented) noteLeft();
          }}
        >
          Apply now
          <ArrowUpRight size={17} />
        </a>
        {mobile ? (
          <button
            type="button"
            className={styles.trackButton}
            aria-label="Add to application tracker"
            disabled={pending !== null || status === "loading"}
            onClick={() => void runAction("tracker")}
          >
            <Columns3 size={18} />
          </button>
        ) : null}
      </div>
    );

  const mobileTools = (
    <section aria-label="Tools for this job" className={`${styles.tools} ${expanded ? styles.expanded : ""}`}>
      <div ref={pills} className={`${styles.actions} ${fadeLeft ? styles.fadeLeft : ""} ${fadeRight ? styles.fadeRight : ""}`}>
        {actions
          .filter((a) => a.id !== "tracker")
          .map(({ id, label, icon: Icon, color }) => (
            <button
              key={id}
              type="button"
              style={{ backgroundColor: expanded ? color : undefined }}
              disabled={!!pending || status === "loading"}
              aria-busy={pending === id}
              onClick={() => (id === "ats" ? fitDialog.current?.showModal() : void runAction(id))}
            >
              <span className={styles.actionIcon} style={expanded ? undefined : { backgroundColor: color }}>
                <Icon size={17} />
              </span>
              <span>{pending === id ? "Opening…" : label}</span>
              <ArrowUpRight className={styles.actionArrow} size={14} />
            </button>
          ))}
      </div>
      <button
        className={styles.mobileToggle}
        type="button"
        aria-label={expanded ? "Collapse tools" : "Expand tools"}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
      </button>
    </section>
  );

  return (
    <main className={styles.page} data-job-page>
      {!pathname.startsWith("/dashboard") && (
        <div className={styles.breadcrumbBand}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <Link href="/jobs">Jobs</Link>
            <span>/</span>
            <span>{job.title}</span>
          </nav>
        </div>
      )}
      <div className={styles.layout}>
        <article className={styles.description}>
          <Link href={`/companies/${company.slug}`} className={styles.mobileCompany}>
            <CompanyLogo trustScore={company.hiringScore ?? 100} name={company.name} logo={company.logo} size={42} className="size-[42px]" />
            <span>
              <small>Job by</small>
              <strong>
                {company.name} <ArrowUpRight size={12} />
              </strong>
            </span>
          </Link>
          {!live && (
            <p className={styles.closed} role="status">
              {expiredJobMessage(job)}
            </p>
          )}
          <div className={styles.titleRow}>
            <h1>{job.title}</h1>
            <div className={styles.utilities}>
              <button type="button" aria-label="Copy job link" onClick={copyLink}>
                <Link2 size={18} />
              </button>
              <BookmarkStatus jobId={job.id} hasUserBookmarked={hasUserBookmarked} onLogin={() => openAuthModal("login", undefined, "job-bookmark")} />
            </div>
          </div>
          <div className={styles.facts}>
            <span>
              <Calendar size={14} />
              Posted{" "}
              {new Date(job.lifecycle?.postedAt ?? job.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                timeZone: "UTC",
              })}
            </span>
            {/* One chip per place (owner, 2026-11-10: "EMEA and LATAM should be independent chips"). */}
            {jobLocations(job.facts, job.region).map((place) => (
              <span key={place}>
                <MapPin size={14} />
                {place}
              </span>
            ))}
            <span>
              <House size={14} />
              {workArrangementLabel(job.facts)}
            </span>
            {job.seniority && (
              <span>
                <ChartNoAxesColumnIncreasing size={14} />
                {job.seniority}
              </span>
            )}
            {chips.map((chip) => (
              <span key={chip.kind} title={chip.detail}>
                {chip.label}
              </span>
            ))}
          </div>
          {apply()}
          {applyOpen && (
            <div className={styles.mobileTools}>
              {mobileTools}
              <dialog ref={fitDialog} className="rw-dialog" aria-label="Check my fit">
                <button className="float-right underline" onClick={() => fitDialog.current?.close()}>
                  Close
                </button>
                <h3>Check my fit</h3>
                <PreviewScoreForm slug={job.slug} fixHref={"/jobs/" + job.slug} />
                {status === "authenticated" && (
                  <button
                    className="underline"
                    onClick={() => {
                      fitDialog.current?.close();
                      void runAction("ats");
                    }}
                  >
                    Use in dashboard
                  </button>
                )}
              </dialog>
            </div>
          )}
          {job.facts && (
            <dl className="my-6 grid gap-3 text-sm empty:hidden">
              {job.facts.timezoneOverlap && (
                <div>
                  <dt className="font-bold">Working hours</dt>
                  <dd>{job.facts.timezoneOverlap}</dd>
                </div>
              )}
              {job.facts.languages.length > 0 && (
                <div>
                  <dt className="font-bold">Required languages</dt>
                  <dd>{job.facts.languages.join(", ")}</dd>
                </div>
              )}
              {job.facts.relocationSupport !== null && (
                <div>
                  <dt className="font-bold">Relocation support</dt>
                  <dd>
                    {job.facts.relocationSupport ? "Available" : "Not provided"}
                    {job.facts.relocationConditions ? ` — ${job.facts.relocationConditions}` : ""}
                  </dd>
                </div>
              )}
              {job.facts.benefits.length > 0 && (
                <div>
                  <dt className="font-bold">Benefits</dt>
                  <dd>{job.facts.benefits.join(" · ")}</dd>
                </div>
              )}
            </dl>
          )}
          {/* The board API sanitizes description HTML before serializing it. */}
          <div
            className={`${styles.body} ql-editor`}
            dangerouslySetInnerHTML={{ __html: job.description.replace(/&nbsp;|\u00a0/g, " ") }}
          />
        </article>
        <aside className={styles.sidebar}>
          <Link href={`/companies/${company.slug}`} className={styles.company}>
            <CompanyLogo trustScore={company.hiringScore ?? 100} name={company.name} logo={company.logo} size={48} className="size-12" />
            <div>
              <small>Job by</small>
              <h2>
                {company.name}
                <ArrowUpRight size={16} />
              </h2>
              <p>{company.about}</p>
            </div>
          </Link>
          {applyOpen && (
            <div className={styles.desktopTools}>
              <section className="rw-box rw-jobfit">
                <details name="job-tools" open>
                  <summary>
                    <Gauge size={18} /> Check my fit <ChevronDown size={16} />
                  </summary>
                  <PreviewScoreForm slug={job.slug} fixHref={"/jobs/" + job.slug} />
                  {status === "authenticated" && (
                    <button onClick={() => void runAction("ats")} disabled={!!pending} className="underline text-sm mb-3">
                      Use in dashboard
                    </button>
                  )}
                </details>
                {actions
                  .filter((a) => a.id !== "ats")
                  .map(({ id, label, icon: Icon, color }) => (
                    <details key={id} name="job-tools">
                      <summary>
                        <Icon style={{ backgroundColor: color }} size={26} />
                        {label}
                        <ChevronDown size={16} />
                      </summary>
                      <p className={styles.toolDescription}>{toolDescriptions[id]}</p>
                      <button
                        className="rw-btn w-full mb-4"
                        type="button"
                        disabled={!!pending || status === "loading"}
                        onClick={() => void runAction(id)}
                      >
                        {pending === id ? "Opening…" : status === "authenticated" ? label : "Sign in to continue"}
                      </button>
                    </details>
                  ))}
              </section>
            </div>
          )}
          {/* The backend sends ads only to signed-out visitors and Free accounts. */}
          <AdSlot slot="job-sidebar" only="desktop" />
        </aside>
      </div>
      <div ref={barAnchor} className={styles.barAnchor} />
      {apply(true)}
      <AdSlot slot="job-bottom" shape="banner" only="mobile" className="px-4 pb-5" />
      {applyDialog}
      {nudgeDialog}
      {account === "signed-out" && <JobAlertSlideIn key={job.id} job={job} />}
    </main>
  );
}
