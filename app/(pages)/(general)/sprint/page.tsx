import FeatureTerms from "@/app/components/tools/FeatureTerms";
import type { Metadata } from "next";
import { absoluteUrl } from "@/app/lib/seo";
import SprintJoin from "@/app/components/sprint/SprintJoin";

// The free 7-day Remote Job Sprint (owner's sales plan, 2026-12-09). A static page: everything here
// is the same for everyone, so it renders once and is served from the cache; the only part that
// knows who is looking is the join button (SprintJoin, a client island). Joining tags the account
// "sprint-2027-01", which the daily mails are sent to.

const TITLE = "The free 7-day Remote Job Sprint";
const DESCRIPTION =
  "Seven days, about 20 minutes a day, starting Monday 4 January 2027: pick 5 remote jobs, fix your resume, tailor and apply to all 5, prepare for the questions, and a live resume teardown with Theo. Free.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/sprint" },
  openGraph: { type: "website", url: absoluteUrl("/sprint"), title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

const DAYS: { day: string; date: string; title: string; body: string; live?: boolean }[] = [
  { day: "Mon", date: "4 Jan", title: "Pick 5 remote jobs you'd love", body: "Choose five real roles you would be glad to get. Everything else this week is aimed at them." },
  { day: "Tue", date: "5 Jan", title: "Score your resume against them", body: "See where your resume falls short for those five jobs, and fix the top 3 gaps." },
  { day: "Wed", date: "6 Jan", title: "Rewrite your headline and summary", body: "The first lines a recruiter reads, rewritten so they match the work you want next." },
  { day: "Thu", date: "7 Jan", title: "Apply to all 5", body: "A tailored resume for each job, sent and tracked, so you know exactly where each one stands." },
  { day: "Fri", date: "8 Jan", title: "Get the questions you're likely to be asked", body: "The questions each of your five jobs is likely to bring, so the first interview isn't a surprise." },
  { day: "Sat", date: "9 Jan", title: "Live resume teardown with Theo", body: "30 minutes on video. Real resumes, fixed live, so you can see what changes and why.", live: true },
  { day: "Sun", date: "10 Jan", title: "Plan your next 30 days", body: "Turn the week into a routine you can keep: how many applications, which roles, what to practise." },
];

export default function SprintPage() {
  return (
    <div className="bg-[#f9f8f1] text-primary rw-sprint">
      <section className="mx-auto max-w-[1000px] px-4 pb-12 pt-12 md:pb-16 md:pt-20">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary/55">Free · 7 days · starts Monday 4 January 2027</p>
        <h1 className="mt-4 max-w-[760px] text-balance text-[2.25rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">The Remote Job <span className="rw-mark">Sprint</span></h1>
        <p className="mt-5 max-w-[640px] text-base leading-relaxed text-primary/70 md:text-lg">
          One week to go from &ldquo;I should start applying&rdquo; to five strong applications sent. About 20 minutes a day, one small step each morning in your inbox.
        </p>
        <SprintJoin className="mt-8" />
        <FeatureTerms />
      </section>

      <section className="mx-auto max-w-[1000px] px-4 pb-16" aria-label="The seven days">
        <ol className="rw-timeline">
          {DAYS.map((d, i) => (
            <li key={d.day} className="grid grid-cols-[64px_1fr] gap-5 items-center py-2 sm:grid-cols-[120px_1fr]">
              <div>
                <p className="text-sm font-extrabold">Day {i + 1}</p>
                <p className="text-xs text-primary/50">
                  {d.day} {d.date}
                </p>
              </div>
              <div>
                <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold leading-snug">
                  {d.title}
                  {d.live ? <span className="rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide">Live</span> : null}
                </h2>
                <p className="mt-1 max-w-[620px] text-sm leading-relaxed text-primary/65">{d.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-primary text-white">
        <div className="mx-auto flex max-w-[1000px] flex-col items-start gap-5 px-4 py-12 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Five applications by Thursday.</h2>
            <p className="mt-2 max-w-[520px] text-sm leading-relaxed text-white/65">Free to join. You&apos;ll need a Remote Worldwide account so the daily steps reach your inbox.</p>
          </div>
          <SprintJoin dark />
        </div>
      </section>
    </div>
  );
}
