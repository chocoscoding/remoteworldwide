import Link from "next/link";
import type { FC, ReactNode } from "react";
import { BackendError } from "@/app/lib/backend";
import { getJourney } from "@/libs/analytics-admin";
import { CREDIT_CLIENT_LABELS, JOURNEY_RANGES, type ApplyCheckSummary, type ExtensionSummary, type JourneyRange, type JourneySummary } from "@/app/lib/tracking/journeyTypes";
import { cardRowHref } from "@/app/lib/tracking/types";
import { countryName } from "@/app/lib/jobs/locationChoice";
import { BarList, Panel, StatTile, percent } from "@/app/components/ADMIN/analytics/Charts";
import JourneyMap from "@/app/components/ADMIN/analytics/JourneyMap";
import ActivityTabs from "@/app/components/ADMIN/analytics/ActivityTabs";
import { cn } from "@/lib/utils";

// How people reach Remote Worldwide and whether they pay (owner, 2026-12-26: "aggressively track
// ... a user's journey"). The map draws where each account made in the range came from, its first
// page, whether it uses the extension, and whether it has paid, is still here or has left; then who
// left and what they used last, the extension from install to removal, the sign-in prompts' conversion, what people said beside what
// we tracked, countries and campaigns. Read from the backend (GET /api/admin/analytics/journey via
// libs/analytics-admin.ts), as Activity's Journey tab; the (fulladmin) layout and the backend both refuse anyone but an ADMIN.
export const dynamic = "force-dynamic";
export const metadata = { title: "Journey", robots: { index: false, follow: false } };

const RANGE_LABEL: Record<JourneyRange, string> = { "7": "7 days", "30": "30 days", "90": "90 days", "365": "1 year", all: "All time" };
const n = (value: number) => value.toLocaleString("en-GB");
const share = (part: number, whole: number) => (whole ? percent(part / whole) : "–");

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
      <ActivityTabs current="journey" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Journey</h1>
          <p className="text-sm text-gray-500">How people reached Remote Worldwide, whether they use the extension, and whether they paid or left.</p>
        </div>
        <nav aria-label="Range" className="flex flex-wrap gap-1.5">
          {JOURNEY_RANGES.map((r) => (
            <Link
              aria-current={r === range ? "page" : undefined}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-bold",
                r === range ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black",
              )}
              href={`/heroshima/activity/journey?range=${r}`}
              key={r}>
              {RANGE_LABEL[r]}
            </Link>
          ))}
        </nav>
      </div>

      {!data ? (
        <div className="rounded-md border border-[#f3c4b8] bg-[#fdeae6] p-4 text-sm text-[#b23c26]" role="alert">
          The journey couldn&apos;t be loaded: {failure ?? "no answer from the backend."}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatTile dark label="Sign-ups" value={data.signups} hint={RANGE_LABEL[range]} />
            <StatTile label="Paid" value={data.paid} hint={`${share(data.paid, data.signups)} of sign-ups`} />
            {data.churn ? <StatTile label="Left" value={data.churn.left} hint={`${share(data.churn.left, data.signups)} of sign-ups, not seen for 14 days`} /> : null}
            <StatTile label="Source tracked" value={share(data.tracked, data.signups)} hint={`${n(data.tracked)} of ${n(data.signups)} accounts`} />
            <StatTile label="Country still to say" value={data.countryMissing} hint={`${n(data.countryAnswered)} have answered`} />
          </div>

          <Panel title="Journey map">
            <JourneyMap data={data} />
          </Panel>

          {data.extension ? <Extension data={data.extension} range={RANGE_LABEL[range]} /> : null}

          {data.applyCheck ? <DidYouApply data={data.applyCheck} range={RANGE_LABEL[range]} /> : null}

          {data.churn ? (
            <Panel
              aside={
                <span className="text-xs text-gray-500">
                  {n(data.churn.leftDayOne)} of {n(data.churn.leftKnown)} with activity recorded never came back after their first day
                </span>
              }
              title="What people who left used last">
              <BarList empty="Nobody who joined in this range has left." rows={data.churn.lastUsed.map((l) => ({ label: l.feature, value: l.people }))} />
            </Panel>
          ) : null}

          <Panel aside={<span className="text-xs text-gray-500">job board, extension, links · {RANGE_LABEL[range]}</span>} title="Sign-in prompts">
            <Prompts rows={data.prompts} />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel aside={<span className="text-xs text-gray-500">tracked · sign-ups · paid</span>} title="Came from">
              <Table
                empty="No accounts in this range."
                head={["Channel", "Sign-ups", "Paid", "Paid %"]}
                rows={data.channels.map((c) => [c.channel, n(c.signups), n(c.paid), share(c.paid, c.signups)])}
              />
            </Panel>
            <Panel aside={<span className="text-xs text-gray-500">what they said, and what we tracked</span>} title="Where did you hear about us?">
              {data.heardFrom.length ? (
                <ul className="flex flex-col divide-y divide-gray-200">
                  {data.heardFrom.map((h) => (
                    <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm" key={h.answer}>
                      <span className="font-semibold">{h.answer}</span>
                      <span className="tabular-nums text-gray-700">
                        {n(h.signups)} <span className="text-xs text-gray-500">· {n(h.paid)} paid</span>
                      </span>
                      <span className="flex w-full flex-wrap gap-1">
                        {h.tracked.slice(0, 5).map((t) => (
                          <span className="rounded border border-gray-300 px-1.5 py-0.5 text-[11px] text-gray-600" key={t.channel}>
                            {t.channel} {t.count}
                          </span>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No answers yet.</p>
              )}
              {data.others.length ? (
                <div className="mt-3 border-t border-gray-200 pt-3">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">Typed under Other</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.others.map((o) => (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs" key={o.text}>
                        {o.text} <span className="text-gray-500">{o.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel aside={<span className="text-xs text-gray-500">sign-ups · paid</span>} title="Countries">
              <BarList
                empty="No accounts in this range."
                rows={data.countries.slice(0, 25).map((c) => ({
                  label: c.country ? countryName(c.country) || c.country : "Not answered yet",
                  value: c.signups,
                  sub: c.paid ? `${n(c.paid)} paid` : undefined,
                }))}
              />
            </Panel>
            <Panel aside={<span className="text-xs text-gray-500">links with utm_campaign</span>} title="Campaigns">
              <Table
                empty="No tagged links led to a sign-up in this range."
                head={["Campaign", "Source / medium", "Sign-ups", "Paid"]}
                rows={data.campaigns.map((c) => [c.campaign, [c.source, c.medium].filter(Boolean).join(" / ") || "–", n(c.signups), n(c.paid)])}
              />
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
};

/** The browser extension from install to removal: who uses it, how far they get, what it spends and what they do in it. */
const Extension: FC<{ data: ExtensionSummary; range: string }> = ({ data, range }) => (
  <Panel
    aside={
      <span className="text-xs text-gray-500">
        {n(data.installs)} installs · {n(data.removals)} removals · {range}
      </span>
    }
    title="Browser extension">
    <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatTile dark label="Ever used it" value={data.people} hint="signed in, all time" />
      <StatTile label="Use it now" value={data.using} hint="in the last 14 days" />
      <StatTile label="Stopped" value={data.stopped} hint="quiet for 14 days" />
      <StatTile label="Removed it" value={data.removed} />
    </div>
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-3">
      <Block title="How far they got">
        <BarList empty="Nobody started using it in this range." rows={data.funnel[0]?.people ? data.funnel.map((f) => ({ label: f.label, value: f.people, sub: share(f.people, data.funnel[0].people) })) : []} />
      </Block>
      <Block title="What they do in it">
        <BarList empty="Nothing recorded yet. This fills once version 0.1.19 is out." rows={data.actions.map((a) => ({ label: a.name, value: a.count, sub: `${a.people} ppl`, href: cardRowHref("extension", a.name, 30) }))} />
      </Block>
      <Block title="Credits, by where they were used">
        <BarList empty="No credits used in this range." rows={data.credits.byClient.map((c) => ({ label: c.client ? CREDIT_CLIENT_LABELS[c.client] ?? c.client : "Before this was kept", value: c.credits, sub: `${c.people} ppl` }))} />
      </Block>
      <Block title="Credits used in the extension">
        <BarList empty="None yet." rows={data.credits.inExtension.map((c) => ({ label: c.feature, value: c.credits, sub: `${c.people} ppl` }))} />
      </Block>
      <Block title="Last thing before they stopped">
        <BarList empty="Nothing recorded yet." rows={data.lastDone.map((l) => ({ label: l.name, value: l.people }))} />
      </Block>
      <Block title="Why they removed it">
        <BarList empty="No reasons given yet." rows={data.reasons.map((r) => ({ label: r.label, value: r.count }))} />
      </Block>
    </div>
  </Panel>
);

/** What people say when they are back from a job's application page. The rest of the askings were left on screen. */
const DidYouApply: FC<{ data: ApplyCheckSummary; range: string }> = ({ data, range }) => (
  <Panel
    aside={
      <span className="text-xs text-gray-500">
        asked {n(data.asked)} times, {n(data.people)} people · {range}
      </span>
    }
    title="Did you apply?">
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
      <Block title="What they said">
        <BarList
          empty="Nobody has been asked in this range."
          rows={
            data.asked
              ? [
                  { label: "Yes", value: data.yes, sub: share(data.yes, data.asked) },
                  { label: "Not yet", value: data.notYet, sub: share(data.notYet, data.asked) },
                  { label: "Not for me", value: data.notForMe, sub: share(data.notForMe, data.asked) },
                  { label: "Closed it", value: data.closed, sub: share(data.closed, data.asked) },
                ]
              : []
          }
        />
      </Block>
      <Block title="Why it was not for them">
        <BarList empty="No reasons given yet." rows={data.reasons.map((r) => ({ label: r.label, value: r.count }))} />
      </Block>
    </div>
  </Panel>
);

const Block: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <div>
    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
    {children}
  </div>
);

const Table: FC<{ head: string[]; rows: ReactNode[][]; empty: string }> = ({ head, rows, empty }) =>
  rows.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-black text-left text-xs uppercase tracking-wide text-gray-500">
            {head.map((h, i) => (
              <th className={cn("py-1.5 pr-3 font-semibold", i > 0 && "text-right")} key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr className="border-b border-gray-200 last:border-0" key={ri}>
              {row.map((cell, ci) => (
                <td className={cn("py-1.5 pr-3", ci > 0 ? "text-right tabular-nums" : "font-medium")} key={ci}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="text-sm text-gray-500">{empty}</p>
  );

/**
 * Each prompt's steps: seen (on screen), opened (pressed, the form opened), then the sign-ups and
 * sign-ins that followed within two hours. Conversion is both over opened. Paid is the accounts made
 * through it that have paid, whenever. Seen is counted only where a prompt shows itself (job page
 * tools and Apply, the bookmark); a link or button that just sits there counts from opened.
 */
const Prompts: FC<{ rows: JourneySummary["prompts"] }> = ({ rows }) => {
  if (!rows.length) return <p className="text-sm text-gray-500">No prompt has been seen or pressed in this range yet.</p>;
  const sorted = [...rows].sort((a, b) => b.opened - a.opened || b.seen - a.seen);
  return (
    <Table
      empty=""
      head={["Prompt", "Seen", "Opened", "Open %", "Signed up", "Signed in", "Converted", "Paid"]}
      rows={sorted.map((p) => [
        p.label,
        p.seen ? n(p.seen) : "–",
        n(p.opened),
        p.seen ? share(p.opened, p.seen) : "–",
        n(p.signedUp),
        n(p.signedIn),
        <span className={cn(p.opened && "font-bold")} key="c">
          {share(p.signedUp + p.signedIn, p.opened)}
        </span>,
        p.accounts ? `${n(p.paid)} of ${n(p.accounts)}` : "–",
      ])}
    />
  );
};

export default Page;
