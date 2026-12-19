"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowRight, Puzzle } from "lucide-react";
import type { JobTileType } from "@/types/main";
import JobTile from "@/app/components/main/JobTileV2";
import { EXTENSION_URL } from "@/app/lib/extension/url";
import PreviewScoreForm from "@/app/components/tools/PreviewScoreForm";
import JobTileSkeletonList from "@/app/components/main/JobTileSkeletonList";

type Listing = { data: JobTileType[]; count: number };
export default function JobListSection({ latestJobs, count }: { latestJobs: JobTileType[]; count: number | null }) {
  const [feed, setFeed] = useState<Listing | null>();
  const [retry, refresh] = useState(0);
  useEffect(() => {
    if (latestJobs.length) return;
    const controller = new AbortController();
    fetch("/api/jobs", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const body = await r.json();
        if (!Array.isArray(body.data)) throw Error();
        if (!controller.signal.aborted) setFeed(body);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFeed(null);
      });
    return () => controller.abort();
  }, [latestJobs.length, retry]);
  const response = latestJobs.length ? { data: latestJobs, count } : feed;
  const jobs = response?.data.slice(0, 10) || [];
  return (
    <section className="rw-wrap rw-latest" aria-labelledby="latest">
      <h2 id="latest" className="mb-6">
        Latest vetted jobs
      </h2>
      <div className="rw-feed">
        <div className="min-w-0">
          {response === undefined ? (
            <JobTileSkeletonList amount={5} />
          ) : response === null ? (
            <p role="alert">
              Listings unavailable.{" "}
              <button
                className="underline"
                onClick={() => {
                  setFeed(undefined);
                  refresh((x) => x + 1);
                }}
              >
                Retry
              </button>
            </p>
          ) : !jobs.length ? (
            <p role="status">No open roles right now.</p>
          ) : (
            jobs.map((job) => <JobTile key={job.id || job.slug} {...job} />)
          )}
          <div className="mt-6 flex justify-center">
            <Link className="rw-btn" href="/jobs">
              View all {response?.count ? response.count.toLocaleString("en-US") + " " : ""}jobs <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <aside>
          <div className="rw-box rw-fit-panel">
            {jobs.length ? (
              <PreviewScoreForm listings={jobs} fixHref="/dashboard/ats" />
            ) : (
              <Link href="/tools/ats-resume-checker" className="rw-btn">
                Check my resume
              </Link>
            )}
          </div>
          <div className="rw-box rw-extension">
            <h3 className="flex items-center gap-2">
              <Puzzle size={21} /> Chrome extension
            </h3>
            <p>Fill applications on the employer’s site with your saved answers. Review before submitting.</p>
            <a href={EXTENSION_URL} className="rw-btn" target="_blank" rel="noreferrer">
              Add to Chrome
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
