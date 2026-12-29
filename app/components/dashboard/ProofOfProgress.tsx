"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Gauge, Mic, Send, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActivity } from "./activity/ActivityProvider";
import { useTracker } from "./tracker/TrackerProvider";
import type { ApplicationStage } from "@/app/lib/applications/types";
import { useApplicationSummary, useApplications } from "@/hooks/queries/useApplicationsQuery";

const STAGE_COLORS = {
  saved: "bg-slate-300", applied: "bg-sky-300", conversation: "bg-[#c8db62]", interviewing: "bg-[#548461]", offer: "bg-amber-300",
};

export default function ProofOfProgress() {
  const [tracker, setTracker] = useState(false);
  const { applications } = useActivity();
  const { columns } = useTracker();
  const summary = useApplicationSummary();
  const rows = useApplications();
  const stages = summary.data?.funnel.stages;
  const reached = (id: ApplicationStage) => stages?.find((stage) => stage.id === id)?.reached;
  const sent = reached("applied");
  const replies = reached("conversation");
  const rate = stages?.find((stage) => stage.id === "conversation")?.conversion;
  const percent = rate == null ? null : Math.round(rate * 100);
  const scores = applications.map((a) => a.atsScore).filter((score): score is number => typeof score === "number");
  const averageAts = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
  const metrics = [
    { label: "Applications", value: sent, icon: Send, color: "bg-[#edf0ff]" },
    { label: "Interviews", value: reached("interviewing"), icon: Mic, color: "bg-[#eaf5de]" },
    { label: "Offers", value: reached("offer"), icon: Trophy, color: "bg-[#fff1d2]" },
  ];
  if (averageAts !== null) metrics.push({ label: "Avg. ATS score", value: averageAts, icon: Gauge, color: "bg-[#f1e9ff]" });

  const query = tracker ? rows : summary;
  return (
    <section className="mt-5 rounded-2xl border border-black/10 bg-white px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">Search stats</h2>
        <div role="group" aria-label="Search stats view" className="flex rounded-lg bg-[#f1f2ec] p-1">
          {["All time", "In tracker"].map((label, index) => (
            <button key={label} type="button" aria-pressed={tracker === Boolean(index)} onClick={() => setTracker(Boolean(index))}
              className="rounded-md px-3 py-1.5 text-xs font-semibold text-black/65 hover:text-primary aria-pressed:bg-white aria-pressed:text-primary aria-pressed:shadow-sm">
              {label}
            </button>
          ))}
        </div>
      </div>
      {query.isError && !query.data ? (
        <p role="alert" className="mt-5 text-sm">
          Couldn’t load results.{" "}
          <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="underline">Retry</button>
        </p>
      ) : query.isPending ? (
        <div role="status" className="mt-4 h-20 animate-pulse rounded-lg bg-black/5"><span className="sr-only">Loading stats</span></div>
      ) : tracker ? (
        <div className="mt-5">
          <div aria-hidden className="flex h-4 gap-1 overflow-hidden rounded-md bg-[#f4f5ee]">
            {columns.filter((column) => column.count > 0).map(({ id, count }) => (
              <div key={id} className={STAGE_COLORS[id]} style={{ flex: count }} />
            ))}
          </div>
          <dl className="mt-4 flex flex-wrap justify-between gap-4">
            {columns.map(({ id, label, count }) => (
              <div key={id} className="flex items-center gap-2">
                <dt className="flex items-center gap-2 text-[13px] text-black/70">
                  <span aria-hidden className={cn("size-2.5 rounded-sm", STAGE_COLORS[id])} />{label}
                </dt>
                <dd className="font-bold tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
          <Link href="/dashboard/tracker" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">
            View full tracker <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-7">
          <div className="flex shrink-0 items-center gap-4 lg:border-r lg:border-black/10 lg:pr-7">
            <div className="relative grid size-20 place-items-center">
              <svg viewBox="0 0 80 80" aria-hidden className="absolute inset-0 -rotate-90" fill="none">
                <circle cx="40" cy="40" r="34" stroke="#e9ebe3" strokeWidth="9" />
                {!!percent && <circle cx="40" cy="40" r="34" pathLength="100" stroke="#222e25" strokeWidth="10" strokeDasharray={`${percent} 100`} />}
                {!!percent && <circle cx="40" cy="40" r="34" pathLength="100" stroke="#e1f073" strokeWidth="7" strokeDasharray={`${percent} 100`} />}
              </svg>
              <span className="text-lg font-extrabold tracking-tight">{percent === null ? "—" : `${percent}%`}</span>
            </div>
            <div>
              <h3 className="text-sm font-bold">Reply rate</h3>
              <p className="mt-1 text-[13px] text-black/60">
                {sent && replies !== undefined ? `${replies} of ${sent} received a reply` : "No applications yet"}
              </p>
            </div>
          </div>
          <dl className={cn("grid flex-1 gap-4 xl:flex xl:justify-around", averageAts === null ? "grid-cols-3" : "grid-cols-2 min-[1150px]:grid-cols-4")}>
            {metrics.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="relative flex flex-col-reverse justify-center gap-0.5 xl:pl-14">
                <dt className="text-[13px] font-medium text-black/65">
                  <span className={cn("absolute left-0 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-xl xl:grid", color)}>
                    <Icon aria-hidden className="size-5 text-primary" />
                  </span>
                  {label}
                </dt>
                <dd className="text-[26px] font-bold leading-tight tabular-nums">{value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
