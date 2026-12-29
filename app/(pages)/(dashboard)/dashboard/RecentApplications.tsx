"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import Avatar from "@/app/components/dashboard/ui/Avatar";
import DashCard from "@/app/components/dashboard/ui/DashCard";
import { useTracker } from "@/app/components/dashboard/tracker/TrackerProvider";
import { COLUMN_LABELS, COLUMN_META } from "@/app/components/dashboard/tracker/tracker-meta";
import { useApplications } from "@/hooks/queries/useApplicationsQuery";
import HomeList from "./HomeList";

export default function RecentApplications({ onOpen }: { onOpen: (id: string) => void }) {
  const { placed, loading } = useTracker();
  const rows = useApplications();
  const byId = new Map(placed.map((entry) => [entry.card.id, entry]));
  const recent = (rows.data ?? [])
    .filter((row) => byId.has(row.id) && row.status !== "saved")
    .sort((a, b) => Date.parse(b.lastTouchedAt) - Date.parse(a.lastTouchedAt));

  return (
    <DashCard className="flex min-w-0 flex-col rounded-2xl px-5 py-4">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">Recent applications</h2>
        <Link href="/dashboard/tracker" className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-bold br-plain-press focus-visible:border-primary focus-visible:shadow-[2px_2px_0_0_#222325]">
          Open tracker <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      {loading ? (
        <div role="status" className="my-4 h-28 animate-pulse rounded-lg bg-black/5">
          <span className="sr-only">Loading applications</span>
        </div>
      ) : rows.isError && !rows.data ? (
        <div role="alert" className="my-6 text-sm">
          Couldn’t load applications.{" "}
          <button type="button" onClick={() => void rows.refetch()} className="font-semibold underline">Retry</button>
        </div>
      ) : recent.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <BriefcaseBusiness className="mb-1 size-6 text-black/45" aria-hidden />
          <p className="text-sm font-semibold">No active applications</p>
          <p className="max-w-xs text-sm text-black/60">When you log an application, you can update its status here.</p>
        </div>
      ) : (
        <HomeList
          items={recent}
          label="applications"
          renderRow={(row) => {
            const { columnId } = byId.get(row.id)!;
            return (
              <button key={row.id} type="button" onClick={() => onOpen(row.id)}
                className="group flex w-full items-center gap-2.5 py-2.5 text-left">
                <Avatar name={row.company} src={row.companyLogo} size="sm" className="rounded-lg border border-black/5" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold group-hover:underline">{row.role}</span>
                  <span className="block truncate text-xs text-black/60">{row.company}</span>
                </span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", COLUMN_META[columnId].pill)}>
                  {COLUMN_LABELS[columnId]}
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 self-center text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
              </button>
            );
          }}
        />
      )}
    </DashCard>
  );
}
