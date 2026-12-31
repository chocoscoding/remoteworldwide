import Link from "next/link";
import type { FC, ReactNode } from "react";
import { BackendError } from "@/app/lib/backend";
import { getJourney } from "@/libs/analytics-admin";
import { CREDIT_CLIENT_LABELS, JOURNEY_RANGES, type ApplyCheckSummary, type ExtensionSummary, type JourneyRange, type JourneySummary } from "@/app/lib/tracking/journeyTypes";
import { cardRowHref } from "@/app/lib/tracking/types";
import { BarList, Panel, SplitBar, percent } from "@/app/components/ADMIN/analytics/Charts";
import ActivityTabs from "@/app/components/ADMIN/analytics/ActivityTabs";
import Views from "@/app/components/ADMIN/analytics/Views";
import { LEFT_EXPLAIN } from "@/app/lib/tracking/explain";
import { cn } from "@/lib/utils";

// Who stops using us, and the browser extension: kept off Activity's other two tabs, which it was
// crowding (owner, 2026-12-31). Built to stay one screen long however much there is:
// one bar for the split, one list at a time. Same answer from the
// backend as the Journey tab (GET /api/admin/analytics/journey); admin only, as there.
export const dynamic = "force-dynamic";
export const metadata = { title: "Churn and extension", robots: { index: false, follow: false } };

const RANGE_LABEL: Record<JourneyRange, string> = { "7": "7 days", "30": "30 days", "90": "90 days", "365": "1 year", all: "All time" };
/** The range a row's own page opens on; it goes no further back than 90 days. */
const ROW_DAYS: Record<JourneyRange, number> = { "7": 7, "30": 30, "90": 90, "365": 90, all: 90 };
const n = (value: number) => value.toLocaleString("en-GB");
const share = (part: number, whole: number) => (whole ? percent(part / whole) : "–");
/** Rows a list shows before "Show N more". */
const TOP = 8;
const Aside: FC<{ children: ReactNode; explain?: string }> = ({ children, explain }) => (
  <span className="text-xs text-gray-500" data-explain={explain}>
    {children}
  </span>
);

const Page = async ({ searchParams }: { searchParams: Promise<{ range?: string }> }) => {
  const asked = (await searchParams).range ?? "30";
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
      <ActivityTabs current="churn" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Churn and extension</h1>
        <nav aria-label="Range" className="flex flex-wrap gap-1.5">
          {JOURNEY_RANGES.map((r) => (
            <Link
              aria-current={r === range ? "page" : undefined}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-bold",
                r === range ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black",
              )}
              href={`/heroshima/activity/churn?range=${r}`}
              key={r}>
              {RANGE_LABEL[r]}
            </Link>
          ))}
        </nav>
      </div>

      {!data ? (
        <div className="rounded-md border border-[#f3c4b8] bg-[#fdeae6] p-4 text-sm text-[#b23c26]" role="alert">
          This couldn&apos;t be loaded: {failure ?? "no answer from the backend."}
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {data.churn ? (
            <Panel
              aside={
                <Aside explain={LEFT_EXPLAIN}>
                  {n(data.churn.left)} of {n(data.signups)} new accounts left
                </Aside>
              }
              className="lg:row-span-2"
              explain="The last part of the product each person touched before they stopped coming."
              title="What people who left used last">
              <BarList empty="Nobody who joined in this range has left." rows={data.churn.lastUsed.map((l) => ({ label: l.feature, value: l.people }))} top={TOP} />
              {data.churn.leftDayOne ? <p className="mt-3 text-xs text-gray-600">{n(data.churn.leftDayOne)} never came back after the day they joined.</p> : null}
            </Panel>
          ) : null}
          {data.extension ? <Extension data={data.extension} days={ROW_DAYS[range]} /> : null}
          {data.applyCheck ? <DidYouApply data={data.applyCheck} /> : null}
        </div>
      )}
    </div>
  );
};

/** What people say when they are back from a job's application page. The rest of the askings were left on screen. */
const DidYouApply: FC<{ data: ApplyCheckSummary }> = ({ data }) => (
  <Panel
    aside={data.asked ? <Aside>{n(data.people)} people</Aside> : null}
    explain="What people press when they come back from a job's application page and we ask if they applied."
    title="Did you apply?">
    <SplitBar
      empty="Nobody has been asked in this range."
      parts={[
        { label: "Yes", value: data.yes, tone: "#c9da4a" },
        { label: "Not yet", value: data.notYet, tone: "#222325" },
        { label: "Not for me", value: data.notForMe, tone: "#e8a08e" },
        { label: "Didn't answer", value: Math.max(0, data.asked - data.yes - data.notYet - data.notForMe), tone: "#d9d9d4", explain: "Closed the question, or left it on the screen." },
      ]}
    />
    {data.reasons.length ? <p className="mt-3 text-xs text-gray-600">Not for me because: {data.reasons.map((r) => `${r.label} ${n(r.count)}`).join(", ")}</p> : null}
  </Panel>
);

/** The browser extension: how its people stand in one bar, then one list at a time. A list with nothing in it isn't offered. */
const Extension: FC<{ data: ExtensionSummary; days: number }> = ({ data, days }) => {
  const lists = [
    { key: "do", label: "What they do", explain: "What people pressed or changed in it.", rows: data.actions.map((a) => ({ label: a.name, value: a.count, sub: `${a.people} ppl`, href: cardRowHref("extension", a.name, days) })) },
    {
      key: "far",
      label: "How far they get",
      explain: "People who started using it in this range, and how many reached each step.",
      rows: data.funnel[0]?.people ? data.funnel.map((f) => ({ label: f.label, value: f.people, sub: share(f.people, data.funnel[0].people) })) : [],
    },
    {
      key: "credits",
      label: "Credits",
      explain: "Credits spent on each surface.",
      rows: data.credits.byClient.map((c) => ({ label: c.client ? (CREDIT_CLIENT_LABELS[c.client] ?? c.client) : "Before this was kept", value: c.credits, sub: `${c.people} ppl` })),
    },
    { key: "spent", label: "Spent on", explain: "What credits were spent on inside the extension.", rows: data.credits.inExtension.map((c) => ({ label: c.feature, value: c.credits, sub: `${c.people} ppl` })) },
    { key: "last", label: "Last thing", explain: "The last thing people did in it before they stopped or removed it.", rows: data.lastDone.map((l) => ({ label: l.name, value: l.people })) },
    { key: "why", label: "Why removed", explain: "The reason people picked on the page Chrome opens when they remove it.", rows: data.reasons.map((r) => ({ label: r.label, value: r.count })) },
  ].filter((list) => list.rows.length);

  return (
    <Panel
      aside={
        <Aside explain="In this range, signed in or not.">
          {n(data.installs)} installs · {n(data.removals)} removals
        </Aside>
      }
      explain="Everyone who has ever used the browser extension, and where they stand now. The bar isn't limited to the range."
      title="Browser extension">
      <SplitBar
        empty="Nobody has used it yet."
        parts={[
          { label: "Use it now", value: data.using, tone: "#c9da4a", explain: "Used it in the last 14 days." },
          { label: "Stopped", value: data.stopped, tone: "#222325", explain: "Still have an account, but haven't used the extension for 14 days." },
          { label: "Removed it", value: data.removed, tone: "#e8a08e", explain: "Took it out of their browser." },
        ]}
      />
      {lists.length ? (
        <Views
          className="mt-4 border-t border-gray-200 pt-3"
          label="About the extension"
          views={lists.map((l) => ({ key: l.key, label: l.label, explain: l.explain, node: <BarList rows={l.rows} top={5} /> }))}
        />
      ) : null}
    </Panel>
  );
};

export default Page;
