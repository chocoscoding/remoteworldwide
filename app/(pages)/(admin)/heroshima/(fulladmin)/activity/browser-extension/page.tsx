import type { FC, ReactNode } from "react";
import { CREDIT_CLIENT_LABELS, type ExtensionSummary, type JourneyRange } from "@/app/lib/tracking/journeyTypes";
import { cardRowHref } from "@/app/lib/tracking/types";
import { BarList, Panel, SplitBar, percent } from "@/app/components/ADMIN/analytics/Charts";
import JourneyScreen from "@/app/components/ADMIN/analytics/JourneyScreen";
import Views from "@/app/components/ADMIN/analytics/Views";

// The browser extension, from install to removal: the only place on Activity it has numbers of its
// own (owner, 2026-12-31). Admin only: the (fulladmin) layout and the backend both refuse anyone else.
export const dynamic = "force-dynamic";
export const metadata = { title: "Extension", robots: { index: false, follow: false } };

/** The range a row's own page opens on; it goes no further back than 90 days. */
const ROW_DAYS: Record<JourneyRange, number> = { "7": 7, "30": 30, "90": 90, "365": 90, all: 90 };
const n = (value: number) => value.toLocaleString("en-GB");
const share = (part: number, whole: number) => (whole ? percent(part / whole) : "0%");
const Aside: FC<{ children: ReactNode; explain?: string }> = ({ children, explain }) => (
  <span className="text-xs text-gray-500" data-explain={explain}>
    {children}
  </span>
);

const Page = async ({ searchParams }: { searchParams: Promise<{ range?: string }> }) => (
  <JourneyScreen href="/heroshima/activity/browser-extension" range={(await searchParams).range} tab="extension" title="Extension">
    {(data, range) => (data.extension ? <Extension data={data.extension} days={ROW_DAYS[range]} /> : <p className="text-sm text-gray-500">Nothing recorded yet.</p>)}
  </JourneyScreen>
);

/** How its people stand in one bar, then one list at a time. A list with nothing in it isn't offered. */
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
          views={lists.map((l) => ({ key: l.key, label: l.label, explain: l.explain, node: <BarList rows={l.rows} tall /> }))}
        />
      ) : null}
    </Panel>
  );
};

export default Page;
