import type { FC, ReactNode } from "react";
import type { ApplyCheckSummary } from "@/app/lib/tracking/journeyTypes";
import { LEFT_EXPLAIN } from "@/app/lib/tracking/explain";
import { BarList, Panel, SplitBar } from "@/app/components/ADMIN/analytics/Charts";
import JourneyScreen from "@/app/components/ADMIN/analytics/JourneyScreen";

// Who stops using us: what they used last, and what people say when they come back from applying.
// Admin only: the (fulladmin) layout and the backend both refuse anyone else.
export const dynamic = "force-dynamic";
export const metadata = { title: "Churn", robots: { index: false, follow: false } };

const n = (value: number) => value.toLocaleString("en-GB");
const Aside: FC<{ children: ReactNode; explain?: string }> = ({ children, explain }) => (
  <span className="text-xs text-gray-500" data-explain={explain}>
    {children}
  </span>
);

const Page = async ({ searchParams }: { searchParams: Promise<{ range?: string }> }) => (
  <JourneyScreen href="/heroshima/activity/churn" range={(await searchParams).range} tab="churn" title="Churn">
    {(data) => (
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {data.churn ? (
          <Panel
            aside={
              <Aside explain={LEFT_EXPLAIN}>
                {n(data.churn.left)} of {n(data.signups)} new accounts left
              </Aside>
            }
            explain="The last part of the product each person touched before they stopped coming."
            title="What people who left used last">
            <BarList empty="Nobody who joined in this range has left." rows={data.churn.lastUsed.map((l) => ({ label: l.feature, value: l.people }))} tall />
            {data.churn.leftDayOne ? <p className="mt-3 text-xs text-gray-600">{n(data.churn.leftDayOne)} never came back after the day they joined.</p> : null}
          </Panel>
        ) : null}
        {data.applyCheck ? <DidYouApply data={data.applyCheck} /> : null}
      </div>
    )}
  </JourneyScreen>
);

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

export default Page;
