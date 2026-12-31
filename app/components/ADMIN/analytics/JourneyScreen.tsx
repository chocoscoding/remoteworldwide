import Link from "next/link";
import type { ReactNode } from "react";
import { BackendError } from "@/app/lib/backend";
import { getJourney } from "@/libs/analytics-admin";
import { JOURNEY_RANGES, type JourneyRange, type JourneySummary } from "@/app/lib/tracking/journeyTypes";
import { cn } from "@/lib/utils";
import ActivityTabs from "./ActivityTabs";

const RANGE_LABEL: Record<JourneyRange, string> = { "7": "7 days", "30": "30 days", "90": "90 days", "365": "1 year", all: "All time" };

/** The frame of Activity's Churn and Extension tabs: tabs, title, range, then what `children` draws from the journey answer (GET /api/admin/analytics/journey). */
const JourneyScreen = async ({
  tab,
  title,
  href,
  range: asked = "30",
  children,
}: {
  tab: "churn" | "extension";
  title: string;
  href: string;
  range?: string;
  children: (data: JourneySummary, range: JourneyRange) => ReactNode;
}) => {
  const range: JourneyRange = (JOURNEY_RANGES as readonly string[]).includes(asked) ? (asked as JourneyRange) : "30";
  let data: JourneySummary | null = null;
  let failure: string | null = null;
  try {
    data = await getJourney(range);
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    failure = error.message || `The backend answered ${error.status}.`;
  }

  return (
    <div className="w-full min-h-screen p-4">
      <ActivityTabs current={tab} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">{title}</h1>
        <nav aria-label="Range" className="flex flex-wrap gap-1.5">
          {JOURNEY_RANGES.map((r) => (
            <Link
              aria-current={r === range ? "page" : undefined}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-bold",
                r === range ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black",
              )}
              href={`${href}?range=${r}`}
              key={r}>
              {RANGE_LABEL[r]}
            </Link>
          ))}
        </nav>
      </div>
      {data ? (
        children(data, range)
      ) : (
        <div className="rounded-md border border-[#f3c4b8] bg-[#fdeae6] p-4 text-sm text-[#b23c26]" role="alert">
          This couldn&apos;t be loaded: {failure ?? "no answer from the backend."}
        </div>
      )}
    </div>
  );
};

export default JourneyScreen;
