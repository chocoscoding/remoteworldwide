import Link from "next/link";
import type { FC } from "react";
import { BackendError } from "@/app/lib/backend";
import { getJourney } from "@/libs/analytics-admin";
import { JOURNEY_RANGES, type JourneyRange, type JourneySummary } from "@/app/lib/tracking/journeyTypes";
import { countryName } from "@/app/lib/jobs/locationChoice";
import { BarList, Folded, Panel, StatTile, percent } from "@/app/components/ADMIN/analytics/Charts";
import JourneyMap from "@/app/components/ADMIN/analytics/JourneyMap";
import ActivityTabs from "@/app/components/ADMIN/analytics/ActivityTabs";
import Views from "@/app/components/ADMIN/analytics/Views";
import { cn } from "@/lib/utils";

// How people reach Remote Worldwide and whether they pay (owner, 2026-12-26: "aggressively track
// ... a user's journey"). The map draws where each account made in the range came from, its first
// page, and whether it has paid; then the sign-in prompts' conversion, what people said beside what
// we tracked, countries and campaigns. Read from the backend (GET /api/admin/analytics/journey via
// libs/analytics-admin.ts), as Activity's Journey tab; the (fulladmin) layout and the backend both refuse anyone but an ADMIN.
export const dynamic = "force-dynamic";
export const metadata = { title: "Journey", robots: { index: false, follow: false } };

const RANGE_LABEL: Record<JourneyRange, string> = { "7": "7 days", "30": "30 days", "90": "90 days", "365": "1 year", all: "All time" };
/** Rows a list shows before "Show N more", so the screen stays short however much there is. */
const TOP = 8;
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
          <p className="text-sm text-gray-500">How people reached Remote Worldwide, and whether they paid.</p>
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
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile dark label="Sign-ups" value={data.signups} hint={RANGE_LABEL[range]} />
            <StatTile label="Paid" explain="Has paid at least once, for a plan or for credits, at any time since signing up." value={data.paid} hint={`${share(data.paid, data.signups)} of sign-ups`} />
            <StatTile label="Source tracked" explain="Accounts where we know how the person reached us. Older accounts, and browsers that sent nothing, are not counted." value={share(data.tracked, data.signups)} hint={`${n(data.tracked)} of ${n(data.signups)} accounts`} />
            <StatTile label="Country still to say" explain="People who haven't told us where they live yet." value={data.countryMissing} hint={`${n(data.countryAnswered)} have answered`} />
          </div>

          <Panel title="Journey map" explain="Left to right: where people came from, the first page they saw, their account, and whether they paid. Thicker means more people. Rest on any card to see what it means.">
            <JourneyMap data={data} />
          </Panel>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Panel
              aside={<span className="text-xs text-gray-500">opened · went on to sign up or in</span>}
              explain="The places that ask a signed-out visitor to sign in. The bar is how many opened it; the green part went on to sign up or sign in. Press one for its other numbers."
              title="Sign-in prompts">
              <Prompts rows={data.prompts} />
            </Panel>
            <section className="rounded-md border border-gray-300 bg-white p-4">
              <Views
                label="Where they came from"
                views={[
                  {
                    key: "channels",
                    label: "Came from",
                    explain: "What we recorded: the link or site that brought them.",
                    node: <BarList empty="No accounts in this range." rows={data.channels.map((c) => ({ label: c.channel, value: c.signups, sub: paidOf(c.paid) }))} top={TOP} />,
                  },
                  { key: "said", label: "What they said", explain: "Their own answer to \"Where did you hear about us?\"", node: <Said answers={data.heardFrom} others={data.others} /> },
                  {
                    key: "countries",
                    label: "Countries",
                    explain: "The country they told us they live in.",
                    node: (
                      <BarList
                        empty="No accounts in this range."
                        rows={data.countries.map((c) => ({ label: c.country ? countryName(c.country) || c.country : "Not answered yet", value: c.signups, sub: paidOf(c.paid) }))}
                        top={TOP}
                      />
                    ),
                  },
                  {
                    key: "campaigns",
                    label: "Campaigns",
                    explain: "Sign-ups from links we tagged with a campaign name.",
                    node: (
                      <BarList
                        empty="No tagged links led to a sign-up in this range."
                        rows={data.campaigns.map((c) => ({ label: [c.campaign, [c.source, c.medium].filter(Boolean).join(" / ")].filter(Boolean).join(" · "), value: c.signups, sub: paidOf(c.paid) }))}
                        top={TOP}
                      />
                    ),
                  },
                ]}
              />
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

const paidOf = (paid: number) => (paid ? `${n(paid)} paid` : undefined);

/** What people answered, each with what we tracked for the same people, and what they typed under Other. */
const Said: FC<{ answers: JourneySummary["heardFrom"]; others: JourneySummary["others"] }> = ({ answers, others }) =>
  answers.length ? (
    <>
      <Folded
        className="flex flex-col divide-y divide-gray-200"
        items={answers.map((h) => (
          <li className="flex items-baseline justify-between gap-3 py-1.5 text-sm" key={h.answer}>
            <span className="min-w-0">
              <span className="font-semibold">{h.answer}</span>
              {h.tracked.length ? (
                <span className="ml-2 text-xs text-gray-500">
                  we saw{" "}
                  {h.tracked
                    .slice(0, 2)
                    .map((t) => `${t.channel} ${n(t.count)}`)
                    .join(", ")}
                </span>
              ) : null}
            </span>
            <span className="flex-none tabular-nums text-gray-700">
              {n(h.signups)}
              {h.paid ? <span className="ml-1.5 text-xs text-gray-500">{n(h.paid)} paid</span> : null}
            </span>
          </li>
        ))}
        top={TOP}
      />
      {others.length ? (
        <details className="mt-2">
          <summary className="cursor-pointer py-1 text-xs font-bold">Typed under Other ({n(others.length)})</summary>
          <p className="mt-1 max-h-40 overflow-y-auto text-xs leading-relaxed text-gray-600">{others.map((o) => (o.count > 1 ? `${o.text} (${n(o.count)})` : o.text)).join(", ")}</p>
        </details>
      ) : null}
    </>
  ) : (
    <p className="text-sm text-gray-500">No answers yet.</p>
  );

/**
 * One line a prompt: how many opened it, and the part of them who signed up or in within two hours.
 * Pressing it shows the rest. Seen is counted only where a prompt shows itself (job page tools and
 * Apply, the bookmark); a link or button that just sits there counts from opened. Paid is the
 * accounts made through it that have paid, whenever.
 */
const Prompts: FC<{ rows: JourneySummary["prompts"] }> = ({ rows }) => {
  if (!rows.length) return <p className="text-sm text-gray-500">No prompt has been seen or pressed in this range yet.</p>;
  const sorted = [...rows].sort((a, b) => b.opened - a.opened || b.seen - a.seen);
  const max = Math.max(...sorted.map((p) => p.opened), 1);
  return (
    <Folded
      items={sorted.map((p) => {
        const converted = p.signedUp + p.signedIn;
        return (
          <li key={p.prompt}>
            <details>
              <summary className="relative flex cursor-pointer list-none items-center justify-between gap-3 overflow-hidden rounded px-2 py-1 text-sm outline-1 -outline-offset-1 outline-black hover:outline focus-visible:outline [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="absolute inset-y-0 left-0 rounded bg-gray-100" style={{ width: `${(p.opened / max) * 100}%` }} />
                <span aria-hidden className="absolute inset-y-0 left-0 rounded bg-[#e1f073]" style={{ width: `${(Math.min(converted, p.opened) / max) * 100}%` }} />
                <span className="relative z-10 min-w-0 truncate" title={p.label}>
                  {p.label}
                </span>
                <span className="relative z-10 flex-none tabular-nums text-gray-700">
                  {n(p.opened)} <b className="ml-1.5 text-[#222325]">{share(converted, p.opened)}</b>
                </span>
              </summary>
              <p className="px-2 pb-1.5 pt-1 text-xs text-gray-600">
                {p.seen ? `Seen ${n(p.seen)} times, ${share(p.opened, p.seen)} opened it. ` : ""}
                {n(p.signedUp)} signed up, {n(p.signedIn)} signed in.{p.accounts ? ` ${n(p.paid)} of its ${n(p.accounts)} new accounts have paid.` : ""}
              </p>
            </details>
          </li>
        );
      })}
      top={TOP}
    />
  );
};

export default Page;
