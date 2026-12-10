"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Calendar,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Columns3,
  FilePlus2,
  Gauge,
  House,
  Link2,
  ListPlus,
  Mail,
  MapPin,
  Maximize2,
  Minimize2,
  Target,
  Users,
} from "lucide-react";
import { toast } from "react-toastify";
import type { JobAndCompany } from "@/types/main";
import { useAuthModal } from "@/app/components/auth/AuthModalProvider";
import BookmarkStatus from "../BookmarkStatus";
import AdSlot from "../AdSlot";
import { saveJob } from "@/app/lib/jobs/api";
import { apiMessage } from "@/app/lib/api/core";
import { atsScoreHref, coverLetterHref, findReferralHref, tailorResumeHref } from "@/app/lib/dashboard/contextParams";
import { createApplication, findDuplicateApplication, newClientId } from "@/app/lib/applications/api";
import { createApplySession, matchApplySession } from "@/app/lib/apply/sessions";
import { fromSavedJob } from "@/app/(pages)/(dashboard)/dashboard/apply/job";
import { isJobLive, canStillApply, expiredJobMessage } from "@/app/lib/jobs/jobLifetime";
import { jobFactChips, jobLocations } from "@/app/lib/jobs/publicJobFacts";
import { qk } from "@/app/lib/query/keys";
import { useApplyWithExtension } from "./ApplyWithExtension";
import { useApplyNudge } from "./ApplyNudge";
import styles from "./JobPage.module.css";
// The description is Quill HTML drawn with Quill's own classes (ql-editor, data-list bullets).
import "react-quill-new/dist/quill.core.css";

const actions = [
  { id: "apply", label: "Apply to job with AI", icon: Target, color: "#e1f073" },
  { id: "ats", label: "ATS score", icon: Gauge, color: "#ffffff" },
  { id: "cover", label: "Cover letter", icon: Mail, color: "#fde3d8" },
  { id: "referrals", label: "Find referrals", icon: Users, color: "#e2ebf8" },
  { id: "resume", label: "Build a resume", icon: FilePlus2, color: "#fcf0c7" },
  { id: "tracker", label: "Add to application tracker", icon: ListPlus, color: "#ffffff" },
] as const;
type Action = (typeof actions)[number]["id"];

function countEvent(id: string, kind: "impression" | "apply-click") {
  const url = `/api/jobs/${encodeURIComponent(id)}/${kind}`;
  try {
    if (navigator.sendBeacon?.(url)) return;
    void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
  } catch {
    /* Analytics must not interrupt the action. */
  }
}

export default function JobPage({ job, hasUserBookmarked }: { job: JobAndCompany; hasUserBookmarked?: boolean }) {
  const { status, data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [compact, setCompact] = useState(false);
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
  const { onApplyClick, dialog: applyDialog } = useApplyWithExtension(
    { id: job.id, applicationUrl: job.applicationUrl },
    { account, onSignIn: () => openAuthModal("login") },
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
    countEvent(job.id, "impression");
  }, [job.id]);

  async function runAction(action: Action) {
    if (!applyOpen) return;
    if (status === "loading" || busy.current) return;
    if (status !== "authenticated") {
      openAuthModal("login");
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
        const application = existing ?? (await createApplySession({ job: fromSavedJob(saved, "board"), clientId: newClientId("app") }));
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
      <div ref={mobile ? bar : undefined} className={mobile ? `${styles.mobileApply} ${docked ? styles.docked : ""}` : styles.applyRow}>
        <a
          href={job.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.apply}
          onClick={(event) => {
            countEvent(job.id, "apply-click");
            // The nudge first; when it shows, the extension prompt waits for another press.
            if (onApplyNudge(event)) return;
            onApplyClick(event);
          }}>
          Apply now
          <ArrowUpRight size={17} />
        </a>
        {mobile ? (
          <button
            type="button"
            className={styles.trackButton}
            aria-label="Add to application tracker"
            disabled={pending !== null || status === "loading"}
            onClick={() => void runAction("tracker")}>
            <Columns3 size={18} />
          </button>
        ) : (
          <span>Goes to {company.name}&apos;s application page</span>
        )}
      </div>
    );

  const tools = (mobile = false) => (
    <section
      aria-label="Tools for this Job"
      className={`${styles.tools} ${!mobile && compact ? styles.compact : ""} ${mobile && expanded ? styles.expanded : ""}`}>
      <div className={styles.toolsHeading}>
        <h2>Tools for this Job</h2>
        <button
          className={styles.desktopToggle}
          type="button"
          aria-label={compact ? "Show as tiles" : "Show as a list"}
          onClick={() => setCompact(!compact)}>
          {compact ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
        </button>
      </div>
      <div
        ref={mobile ? pills : undefined}
        className={`${styles.actions} ${mobile && fadeLeft ? styles.fadeLeft : ""} ${mobile && fadeRight ? styles.fadeRight : ""}`}>
        {actions
          .filter((action) => !mobile || action.id !== "tracker")
          .map(({ id, label, icon: Icon, color }) => (
            <button
              key={id}
              type="button"
              style={{ backgroundColor: (mobile && !expanded) || (!mobile && compact) ? undefined : color }}
              disabled={pending !== null || status === "loading"}
              aria-busy={pending === id}
              onClick={() => void runAction(id)}>
              <span
                className={styles.actionIcon}
                style={
                  (mobile && !expanded) || (!mobile && compact)
                    ? { backgroundColor: id === "tracker" ? "#222325" : color, color: id === "tracker" ? "white" : undefined }
                    : undefined
                }>
                <Icon size={17} />
              </span>
              <span>{pending === id ? "Opening…" : label}</span>
              {!mobile && compact ? (
                <ChevronRight className={styles.actionArrow} size={16} />
              ) : (
                <ArrowUpRight className={styles.actionArrow} size={14} />
              )}
            </button>
          ))}
      </div>
      {mobile && (
        <button
          className={styles.mobileToggle}
          type="button"
          aria-label={expanded ? "Collapse tools" : "Expand tools"}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </button>
      )}
    </section>
  );

  return (
    <main className={styles.page}>
      {!pathname.startsWith("/dashboard") && (
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <Link href="/jobs">Jobs</Link>
          <span>/</span>
          <span>{job.title}</span>
        </nav>
      )}
      <div className={styles.layout}>
        <article className={styles.description}>
          <Link href={`/companies/${company.slug}`} className={styles.mobileCompany}>
            {company.logo ? (
              <Image src={company.logo} alt="" width={42} height={42} />
            ) : (
              <span className={styles.initial}>{company.name.slice(0, 1)}</span>
            )}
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
              <BookmarkStatus jobId={job.id} hasUserBookmarked={hasUserBookmarked} onLogin={() => openAuthModal("login")} />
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
              {job.facts?.remotePolicy?.replace(/-/g, " ") ?? "Remote"}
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
          {applyOpen && <div className={styles.mobileTools}>{tools(true)}</div>}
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
          <section className="my-6 rounded-xl border border-black/10 bg-gray-50 p-4 text-sm" aria-label="Listing source">
            <h2 className="font-bold">About this listing</h2>
            <p className="mt-2">The role description below includes material from {company.name}&apos;s posting. Check the source for current availability, eligible locations and application requirements.</p>
            <p className="mt-2 flex flex-wrap gap-4">
              <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">View the source posting</a>
              <Link href="/how-we-list-jobs" className="underline">How to evaluate a listing</Link>
            </p>
          </section>
          {/* The board API sanitizes description HTML before serializing it. */}
          <div
            className={`${styles.body} ql-editor`}
            dangerouslySetInnerHTML={{ __html: job.description.replace(/&nbsp;|\u00a0/g, " ") }}
          />
        </article>
        <aside className={styles.sidebar}>
          <Link href={`/companies/${company.slug}`} className={styles.company}>
            {company.logo ? (
              <Image src={company.logo} alt="" width={48} height={48} />
            ) : (
              <span className={styles.initial}>{company.name.slice(0, 1)}</span>
            )}
            <div>
              <small>Job by</small>
              <h2>
                {company.name}
                <ArrowUpRight size={16} />
              </h2>
              <p>{company.about}</p>
            </div>
          </Link>
          {applyOpen && <div className={styles.desktopTools}>{tools()}</div>}
          {/* The backend sends ads only to signed-out visitors and Free accounts. */}
          <AdSlot slot="job-sidebar" only="desktop" />
        </aside>
      </div>
      <div ref={barAnchor} className={styles.barAnchor} />
      {apply(true)}
      <AdSlot slot="job-bottom" shape="banner" only="mobile" className="px-4 pb-5" />
      {applyDialog}
      {nudgeDialog}
    </main>
  );
}
