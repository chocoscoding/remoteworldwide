import ApplyCountries from "@/app/components/ADMIN/analytics/ApplyCountries";
import Link from "next/link";
import { BackendError } from "@/app/lib/backend";
import { getActivityOverview } from "@/libs/analytics-admin";
import { getPageCounts } from "@/libs/sales-admin";
import { cardRowHref, type ActivityOverview } from "@/app/lib/tracking/types";
import { BarList, DayColumns, Folded, Panel, StatTile } from "@/app/components/ADMIN/analytics/Charts";
import EventRow from "@/app/components/ADMIN/analytics/EventRow";
import ActivityTabs from "@/app/components/ADMIN/analytics/ActivityTabs";
import Views from "@/app/components/ADMIN/analytics/Views";

// Everything happening on the platform: who is active, what they use, which pages and presses, and
// the latest things people did. A row of the use, pages, presses and changes cards opens its own
// page with every event it counted (activity/[card]). Read from the backend's tracking
// (libs/analytics-admin.ts); the (fulladmin) layout hides it from anyone who isn't an ADMIN and
// the backend refuses them too.
export const dynamic = "force-dynamic";
export const metadata = { title: "Activity", robots: { index: false, follow: false } };

const RANGES = [7, 30, 90] as const;
/** Rows a list shows before "Show N more", so the screen stays short however much there is. */
const TOP = 8;

const Page = async ({ searchParams }: { searchParams: Promise<{ days?: string }> }) => {
  const asked = Number.parseInt((await searchParams).days ?? "30", 10);
  const days = (RANGES as readonly number[]).includes(asked) ? asked : 30;

  let data: ActivityOverview | null = null;
  let failure: string | null = null;
  // Cookieless counts by everyone, always the last 30 days whatever the range above. Its own answer:
  // a miss here leaves the rest of the screen standing.
  const pageCountsPromise = getPageCounts(30);
  try {
    data = await getActivityOverview(days);
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    failure = error.message || `The backend answered ${error.status}.`;
  }
  const pageCounts = await pageCountsPromise;

  return (
    <div className="w-full min-h-screen p-4">
      <ActivityTabs current="everyone" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Activity</h1>
          <p className="text-sm text-gray-500">What everyone is doing on Remote Worldwide. Open a person from the feed or from Users to see their own timeline.</p>
        </div>
        <nav aria-label="Range" className="flex gap-1.5">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/heroshima/activity?days=${r}`}
              aria-current={r === days ? "page" : undefined}
              className={`rounded-md border px-3 py-1.5 text-xs font-bold ${r === days ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black"}`}>
              {r} days
            </Link>
          ))}
        </nav>
      </div>

      {!data ? (
        <div role="alert" className="rounded-md border border-[#f3c4b8] bg-[#fdeae6] p-4 text-sm text-[#b23c26]">
          The activity couldn&apos;t be loaded: {failure ?? "no answer from the backend."}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
            <StatTile label="Users" value={data.totals.users} dark />
            <StatTile label={`New, ${days} d`} value={data.totals.newUsers} />
            <StatTile label="Active today" value={data.totals.activeToday} />
            <StatTile label="Active 7 d" value={data.totals.active7} />
            <StatTile label="Active 30 d" value={data.totals.active30} />
            <StatTile label="Paying" explain="On a paid plan now." value={data.totals.paying} hint={`Basic ${data.plans.basic} · Pro ${data.plans.pro} · Ultra ${data.plans.ultra}`} />
            <StatTile label={`Events, ${days} d`} explain="Every page opened, button pressed and change saved." value={data.totals.events} />
            <StatTile label={`Visitors, ${days} d`} value={data.totals.visitors} hint="Signed out, analytics accepted" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Active people a day">
              <DayColumns days={data.daily.map((d) => ({ day: d.day, value: d.users, title: `${d.day}: ${d.users} people, ${d.events} events, ${d.pageViews} pages` }))} />
            </Panel>
            <Panel title="Sign-ups a day">
              <DayColumns days={data.daily.map((d) => ({ day: d.day, value: d.signups, title: `${d.day}: ${d.signups} sign-ups` }))} />
            </Panel>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-3">
            <section className="rounded-md border border-gray-300 bg-white p-4 lg:col-span-2">
              <Views
                label="What to rank"
                views={[
                  {
                    key: "features",
                    label: "What people use",
                    explain: "Everything recorded, by the part of the product it happened in. The bar is how many times, then how many people.",
                    node: <BarList top={TOP} rows={data.features.map((f) => ({ label: f.feature, value: f.count, sub: `${f.users} ppl`, href: cardRowHref("features", f.feature, days) }))} />,
                  },
                  {
                    key: "pages",
                    label: "Pages",
                    explain: "Pages opened, most opened first.",
                    node: <BarList top={TOP} rows={data.pages.map((p) => ({ label: p.path, value: p.count, sub: `${p.users} ppl`, href: cardRowHref("pages", p.path, days) }))} />,
                  },
                  {
                    key: "clicks",
                    label: "Presses",
                    explain: "Buttons and links people pressed.",
                    node: <BarList top={TOP} rows={data.clicks.map((c) => ({ label: c.name, value: c.count, sub: `${c.users} ppl`, href: cardRowHref("clicks", c.name, days) }))} />,
                  },
                  {
                    key: "api",
                    label: "Changes made",
                    explain: "Things people saved, changed or deleted, by the address our server was called on.",
                    node: <BarList top={TOP} rows={data.api.map((a) => ({ label: a.name, value: a.count, sub: `${a.users} ppl`, href: cardRowHref("api", a.name, days) }))} />,
                  },
                ]}
              />
            </section>
            <div className="flex flex-col gap-4">
              <Panel title="Plans" explain="How many accounts are on each plan now.">
                <BarList rows={(["free", "basic", "pro", "ultra"] as const).map((tier) => ({ label: tier[0].toUpperCase() + tier.slice(1), value: data.plans[tier] }))} />
              </Panel>
              <Panel title="Devices">
                <BarList top={3} rows={data.devices.map((d) => ({ label: `${d.os}${d.mobile ? " (phone)" : ""}`, value: d.count }))} />
              </Panel>
            </div>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Panel
              title="Apply clicks by country"
              explain="The country each visitor said they live in. Every Apply press counts, repeats too."
              aside={<span className="text-xs text-gray-500">Last {days} days</span>}>
              <ApplyCountries rows={data.applyCountries} top={5} />
            </Panel>
            <Panel
              title="Page views"
              explain="Everyone, signed in or not, always the last 30 days. Counted without cookies or ids."
              aside={pageCounts.data ? <span className="text-xs text-gray-500">{pageCounts.data.total.toLocaleString("en-GB")} in 30 days</span> : null}>
              {pageCounts.data ? (
                <BarList top={5} rows={pageCounts.data.top.map((p) => ({ label: p.path, value: p.count }))} />
              ) : (
                <p className="text-sm text-gray-500">Page counts couldn&apos;t be loaded: {pageCounts.error}</p>
              )}
            </Panel>
          </div>

          <Panel title="Latest, everyone" aside={<Link href="/heroshima/users" className="text-xs font-semibold hover:underline">All users →</Link>}>
            {data.recent.length ? (
              <Folded className="block" top={TOP} items={data.recent.map((e) => <EventRow key={e.id} event={e} user={e.user} />)} />
            ) : (
              <p className="text-sm text-gray-500">Nothing recorded yet.</p>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
};

export default Page;
