"use client";
import React, { FC, Suspense, useEffect, useRef } from "react";
import { Calendar, ChartNoAxesColumnIncreasing, MapPinned, Zap } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import BookmarkStatus from "../BookmarkStatus";
import type { Job } from "@/types/main";
import { toast } from "react-toastify";
import { LinkIcon, type LinkIconHandle } from "@/components/ui/link-icon";
import { isJobLive, canStillApply, expiredJobMessage } from "@/app/lib/jobs/jobLifetime";
import { jobFactChips, jobLocations } from "@/app/lib/jobs/publicJobFacts";
import { useApplyNudge } from "./ApplyNudge";
import "react-quill-new/dist/quill.bubble.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false, loading: () => <JobDescriptionSkeleton /> });

const JobDescriptionSkeleton: FC = () => {
  return (
    <div className="animate-pulse space-y-2">
      <div className="h-5 bg-gray-300 rounded w-full mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-3/4 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-full mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-1/2 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-5/6 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-2/3 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-1/4 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-3/5 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-4/5 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-1/3 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-3/4 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-1/6 mt-7"></div>
      <div className="h-5 bg-gray-300 rounded w-full mt-7"></div>
    </div>
  );
};

/**
 * Counts one event for the admin's job page: a view of the page (`impression`) or a press of
 * "Apply Now" (`apply-click`), through the site's rewrite to the backend's POST /api/jobs/:id/<kind>.
 * A beacon outlives the tab switch the link causes and never holds anything up; anything that fails
 * here is dropped, because the visitor comes first.
 */
const countJobEvent = (jobId: string, kind: "impression" | "apply-click") => {
  const url = `/api/jobs/${encodeURIComponent(jobId)}/${kind}`;
  try {
    if (navigator.sendBeacon?.(url)) return;
    void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
  } catch {
    // Nothing to do: the page and its link work without it.
  }
};

/** One impression per listing per tab, so a refresh or coming back to the page is not a second view. */
const firstViewInTab = (jobId: string): boolean => {
  const key = `rww:job-seen:${jobId}`;
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {
    // Storage blocked: count it, the backend's limit still caps a loop.
  }
  return true;
};

const JobDescription: FC<{ data: Job; hasUserBookmarked?: boolean; showBookmark?: boolean; trackApply?: boolean }> = ({
  data,
  showBookmark = true,
  hasUserBookmarked,
  trackApply = true,
}) => {
  const { title, description, createdAt, seniority, applicationUrl } = data;
  const refEye = useRef<LinkIconHandle>(null);
  const { status } = useSession();
  // Only where apply clicks count (not the admin's own page): a signed-out visitor's second job asks once (ApplyNudge.tsx).
  const { onApplyClick: onApplyNudge, dialog: nudgeDialog } = useApplyNudge(
    { id: data.id, slug: data.slug, applicationUrl, title, companyName: (data as { company?: { name?: string } }).company?.name ?? "" },
    !trackApply ? "signed-in" : status === "loading" ? "loading" : status === "authenticated" ? "signed-in" : "signed-out",
  );

  // A view of the listing's page, counted once it is in a browser (crawlers that only read the HTML
  // never run this). `trackApply` is false on the admin's own page, which counts neither.
  useEffect(() => {
    if (trackApply && firstViewInTab(data.id)) countJobEvent(data.id, "impression");
  }, [trackApply, data.id]);

  const copyJobLink = () => {
    navigator.clipboard
      .writeText(window.location.origin + "/jobs/" + data.slug)
      .then(() => {
        toast.dismiss("copied");
      })
      .then(() => {
        toast.success("🔗 Link Copied", {
          icon: false,
          position: "top-center",
          style: { top: "0.05rem", width: "fit-content" },
          autoClose: 500,
          toastId: "copied",
        });
      })
      .catch((err) => {
        console.error("Failed to copy: ", err);
      });
    refEye.current?.startAnimation();
  };
  return (
    <div className="bg-white w-full min-h-screen rounded-lg drop-shadow-primary outline outline-2 outline-black overflow-hidden">
      {/* expired job */}

      {/* The same rule that drops the page's JobPosting markup and noindexes it. A <p>: the job title is the page's one h1. */}
      {!isJobLive(data) && (
        <div className="w-full rounded-b-xl bg-red-500 text-white text-center py-2">
          <p className="font-semibold text-sm">{expiredJobMessage(data)}</p>
        </div>
      )}

      <div className=" p-3 sm:p-4 w-full">
        <section className="mt-3 flex w-full flex-wrap xs:flex-row flex-col">
          <div className="w-full flex-1">
            <h1 className="font-semibold text-2xl md:text-3xl mb-1 sm:mb-3 w-full break-words text-pretty">{title}</h1>
            <text className="text-lime-500 mb-1.5">Posted: {new Date(createdAt).toLocaleDateString("en-GB")}</text>
            <div className="w-full flex flex-col flex-wrap gap-1 my-1">
              <h2 className="text-gray-500 text-sm md:text-lg flex flex-shrink-0 items-center gap-1 md:gap-1.5">
                <MapPinned className="w-3 md:w-4 text-gray-400" />
                <span>
                  {jobLocations(data.facts, data.region).join(", ")}
                </span>
              </h2>
              <h2 className="text-gray-500 text-sm md:text-lg flex flex-shrink-0 items-center gap-1 md:gap-1.5">
                <Calendar className="w-3 md:w-4 text-gray-400" />
                <span>Remote</span>
              </h2>
              <h2 className="text-gray-500 text-sm md:text-lg flex flex-shrink-0 items-center gap-1 md:gap-1.5">
                <ChartNoAxesColumnIncreasing className="w-3 md:w-4 text-gray-400" />
                <span>{seniority}</span>
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">{jobFactChips(data.facts).map(chip => <span key={chip.kind} title={chip.detail} className="rounded-full bg-secondary px-3 py-1 text-sm">{chip.label}</span>)}</div>
          </div>
          <div className="flex justify-end gap-3 flex-shrink-0 w-fit">
            <button
              className="h-8 w-8 rounded-lg border hover:bg-gray-50 flex items-center justify-center cursor-pointer text-gray-500 hover:text-black"
              onMouseLeave={() => refEye.current?.stopAnimation()}
              onClick={copyJobLink}>
              <LinkIcon ref={refEye} className="w-[1.2rem]" />
            </button>
            {showBookmark && <BookmarkStatus hasUserBookmarked={hasUserBookmarked} jobId={data.id} />}
          </div>
        </section>
        <hr className="bg-gray-500 my-6" />
        <section className="middle min-h-[50vh]" id="jd">
          <Suspense fallback={<p>Loading...</p>}>
            <ReactQuill  value={description} readOnly={true} theme={"bubble"} />
          </Suspense>
        </section>
        {canStillApply(data) ? <Link
          href={applicationUrl}
          target="_blank"
          onClick={
            trackApply
              ? (event) => {
                  countJobEvent(data.id, "apply-click");
                  onApplyNudge(event);
                }
              : undefined
          }
          className="bg-primary text-white w-full h-12 text-lg flex justify-center gap-3 items-center hover:rounded-lg transition-all mt-5 rounded-md">
          <Zap />
          <span className="font-bold">Apply Now</span>
        </Link> : <Link href="/jobs" className="mt-5 block font-semibold underline">Browse current openings</Link>}
      </div>
      {nudgeDialog}
    </div>
  );
};

export default JobDescription;
