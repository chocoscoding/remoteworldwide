import type { FC, ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Search, X } from "lucide-react";
import { getPlaybookPeople, getPlaybookRun, getPlaybookSends, getSentMail } from "@/libs/mail-admin";
import {
  PEOPLE_FILTERS,
  SEND_OUTCOMES,
  UNSUBSCRIBE_REASON_LABELS,
  type MailPlaybook,
  type MailTemplate,
  type PeopleFilter,
  type PlaybookName,
  type PlaybookReport,
  type PlaybookRunDetail,
  type PlaybookStepStats,
  type SendOutcome,
  type SentMail,
} from "@/app/lib/mail/types";
import { BarList, Panel } from "@/app/components/ADMIN/analytics/Charts";
import { CONTEXT, HBars, METRIC, TimeSeries, num } from "@/app/components/mail/charts";
import { FeedbackBlock, RatingsByMail } from "@/app/components/mail/reports";
import { Chip, Empty, ErrorBox, INPUT_SM, Notice } from "@/app/components/mail/ui";
import { EMPTY_TOTALS, dateTime, money, n, pct, shortWhen } from "@/app/components/mail/format";
import { exitText, historyText, mailState, planLabel, shortState, stopNamer, type Tone } from "@/app/components/mail/playbook/activity";
import { shortLink } from "@/app/lib/mail/userMail";
import { cn } from "@/lib/utils";
import { DOT, JourneyStrip, MailDots, MailTrack } from "./Journey";

// What really happened in a playbook, as three views beside the flow: People (everyone who entered,
// where they are or why they left, and one person's whole story), Mails (every mail it sent, what the
// person did with it, and the mail itself drawn again for them) and Results (the numbers). Each view
// is a server render driven by the URL (?view=, filters, ?run=, ?send=), so a link opens the same screen.

export const VIEWS = ["flow", "people", "mails", "results"] as const;
export type View = (typeof VIEWS)[number];

export type ActivityParams = { view: View; status: PeopleFilter; outcome: SendOutcome; q: string; step: string; page: number; run: string; send: string };

const ID = /^[a-f\d]{24}$/i;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export const activityParams = (sp: Record<string, string | string[] | undefined>): ActivityParams => {
  const view = one(sp.view) as View;
  const status = one(sp.status) as PeopleFilter;
  const outcome = one(sp.outcome) as SendOutcome;
  const step = one(sp.step);
  return {
    view: VIEWS.includes(view) ? view : "flow",
    status: PEOPLE_FILTERS.includes(status) ? status : "all",
    outcome: SEND_OUTCOMES.includes(outcome) ? outcome : "all",
    q: one(sp.q).slice(0, 120),
    step: /^[\w-]{1,64}$/.test(step) ? step : "",
    page: Math.max(1, Math.floor(Number(one(sp.page))) || 1),
    run: ID.test(one(sp.run)) ? one(sp.run) : "",
    send: ID.test(one(sp.send)) ? one(sp.send) : "",
  };
};

/** A link to this page with some params changed; empty and default values are left out. */
const hrefFor = (base: string, p: ActivityParams, change: Partial<ActivityParams>) => {
  const next = { ...p, ...change };
  const qs = new URLSearchParams();
  if (next.view !== "flow") qs.set("view", next.view);
  if (next.view === "people" && next.status !== "all") qs.set("status", next.status);
  if (next.view === "mails" && next.outcome !== "all") qs.set("outcome", next.outcome);
  if (next.view !== "flow" && next.view !== "results") {
    if (next.q) qs.set("q", next.q);
    if (next.step) qs.set("step", next.step);
    if (next.page > 1) qs.set("page", String(next.page));
    if (next.run) qs.set("run", next.run);
    if (next.send) qs.set("send", next.send);
  }
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
};

/* ---------------------------------------------------------------------------------------- tabs */

export const ViewTabs: FC<{ base: string; p: ActivityParams; people: number; mails: number }> = ({ base, p, people, mails }) => {
  const tabs: Array<{ view: View; label: string; count?: number }> = [
    { view: "flow", label: "Flow" },
    { view: "people", label: "People", count: people },
    { view: "mails", label: "Mails", count: mails },
    { view: "results", label: "Results" },
  ];
  return (
    <nav aria-label="Playbook views" className="flex gap-1 border-b border-gray-200">
      {tabs.map((t) => {
        const on = p.view === t.view;
        return (
          <Link
            key={t.view}
            href={hrefFor(base, { ...p, q: "", step: "", page: 1, run: "", send: "", status: "all", outcome: "all" }, { view: t.view })}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-semibold",
              on ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black",
            )}>
            {t.label}
            {t.count !== undefined ? <span className="ml-1.5 text-xs font-normal tabular-nums text-gray-400">{n(t.count)}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
};

/* ---------------------------------------------------------------------------------------- shared */

type Ctx = {
  base: string;
  p: ActivityParams;
  playbook: MailPlaybook;
  stats: PlaybookStepStats[];
  stepName: (id: string | null, v?: number | null) => string;
  /** The step with its mail's own name. */
  longName: (id: string) => string;
  mailName: (id: string) => string;
};

export const makeCtx = (base: string, p: ActivityParams, playbook: MailPlaybook, templates: MailTemplate[], stats: PlaybookStepStats[], playbooks: PlaybookName[]): Ctx => {
  const names = stopNamer(playbook.steps ?? [], templates, playbooks);
  return { base, p, playbook, stats, stepName: names.name, longName: names.long, mailName: names.mailName };
};

const FilterChip: FC<{ href: string; on: boolean; label: string; count?: number }> = ({ href, on, label, count }) => (
  <Link
    href={href}
    scroll={false}
    aria-current={on ? "true" : undefined}
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
      on ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black hover:text-black",
    )}>
    {label}
    {count !== undefined ? <span className={cn("tabular-nums", on ? "text-white/70" : "text-gray-400")}>{n(count)}</span> : null}
  </Link>
);

/** A GET search box that keeps the view and its filter. */
const SearchBox: FC<{ base: string; p: ActivityParams; placeholder: string }> = ({ base, p, placeholder }) => (
  <form method="get" action={base} className="flex flex-wrap items-center gap-2">
    <input type="hidden" name="view" value={p.view} />
    {p.view === "people" && p.status !== "all" ? <input type="hidden" name="status" value={p.status} /> : null}
    {p.view === "mails" && p.outcome !== "all" ? <input type="hidden" name="outcome" value={p.outcome} /> : null}
    <label className="relative">
      <span className="sr-only">Search</span>
      <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" aria-hidden />
      <input name="q" defaultValue={p.q} placeholder={placeholder} className={cn(INPUT_SM, "w-56 pl-7")} />
    </label>
    {p.step ? <input type="hidden" name="step" value={p.step} /> : null}
    <button type="submit" className="sr-only">
      Search
    </button>
    {p.q ? (
      <Link href={hrefFor(base, p, { q: "", page: 1 })} scroll={false} className="text-xs font-semibold text-gray-500 hover:text-black hover:underline">
        Clear
      </Link>
    ) : null}
  </form>
);

const Pager: FC<{ base: string; p: ActivityParams; page: number; pages: number; total: number; noun: string }> = ({ base, p, page, pages, total, noun }) =>
  pages > 1 ? (
    <div className="flex items-center gap-3 px-3 py-2 text-xs text-gray-500">
      {page > 1 ? (
        <Link href={hrefFor(base, p, { page: page - 1, run: "", send: "" })} scroll={false} className="font-semibold text-gray-600 hover:text-black hover:underline">
          Previous
        </Link>
      ) : null}
      <span>
        Page {page} of {pages} · {n(total)} {noun}
      </span>
      {page < pages ? (
        <Link href={hrefFor(base, p, { page: page + 1, run: "", send: "" })} scroll={false} className="font-semibold text-gray-600 hover:text-black hover:underline">
          Next
        </Link>
      ) : null}
    </div>
  ) : null;

/** The list across the page; the open item takes the right-hand side (sticky on wide screens). */
const SideBySide: FC<{ list: ReactNode; detail: ReactNode }> = ({ list, detail }) => (
  <div className={cn("grid items-start gap-5", detail && "lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)]")}>
    <div className="min-w-0">{list}</div>
    {detail ? <aside className="min-w-0 rounded-md bg-white p-5 br-shadow lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">{detail}</aside> : null}
  </div>
);

const CloseLink: FC<{ href: string }> = ({ href }) => (
  <Link href={href} scroll={false} aria-label="Close" className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-black">
    <X className="h-4 w-4" aria-hidden />
  </Link>
);

/** A mail's life as lines: delivered, opened, clicked links, replied, feedback, unsubscribed, goal. */
const MailEvents: FC<{ m: SentMail }> = ({ m }) => {
  const lines: Array<{ at: string | null; text: ReactNode; tone?: "good" | "bad" }> = [];
  lines.push({ at: dateTime(m.sentAt), text: m.status === "failed" ? `Failed to send${m.failReason ? `: ${m.failReason}` : ""}` : "Sent", tone: m.status === "failed" ? "bad" : undefined });
  if (m.deliveredAt) lines.push({ at: dateTime(m.deliveredAt), text: "Delivered" });
  if (m.bouncedAt) lines.push({ at: dateTime(m.bouncedAt), text: `Bounced${m.bounceType ? ` (${m.bounceType})` : ""}`, tone: "bad" });
  if (m.firstOpenedAt) lines.push({ at: dateTime(m.firstOpenedAt), text: `Opened${m.opens > 1 ? `, ${n(m.opens)} times` : ""} (an estimate)` });
  if (m.firstClickedAt)
    lines.push({
      at: dateTime(m.firstClickedAt),
      tone: "good",
      text: (
        <>
          Clicked {n(m.clicks)} {m.clicks === 1 ? "time" : "times"}
          {m.links.length ? (
            <span className="block text-xs text-gray-500">
              {m.links.map((l) => (
                <span key={l.url} className="block truncate" title={l.url}>
                  {shortLink(l.url)} · {n(l.clicks)}
                </span>
              ))}
            </span>
          ) : null}
        </>
      ),
    });
  if (m.repliedAt)
    lines.push({
      at: dateTime(m.repliedAt),
      tone: "good",
      text: (
        <>
          Replied
          {m.reply ? <span className="mt-0.5 block rounded border-l-2 border-black bg-gray-50 px-2 py-1 text-xs text-gray-700">“{m.reply}”</span> : null}
          {m.threadId ? (
            <Link href={`/heroshima/outreach/inbox/${m.threadId}`} className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-semibold hover:underline">
              Open the conversation <ArrowUpRight className="h-3 w-3" aria-hidden />
            </Link>
          ) : null}
        </>
      ),
    });
  if (m.feedback) lines.push({ at: null, text: `Rated the mail “${m.feedback}”` });
  if (m.complainedAt) lines.push({ at: dateTime(m.complainedAt), text: "Marked it as spam", tone: "bad" });
  if (m.unsubscribedAt) lines.push({ at: dateTime(m.unsubscribedAt), text: "Unsubscribed", tone: "bad" });
  if (m.convertedGoal) lines.push({ at: null, text: `Led to the goal (${m.convertedGoal})`, tone: "good" });
  return (
    <ol className="flex flex-col gap-1 text-sm">
      {lines.map((l, i) => (
        <li key={i} className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
          <span className="text-xs tabular-nums text-gray-500">{l.at}</span>
          <span className={cn(l.tone === "good" ? "font-semibold" : "", l.tone === "bad" ? "text-[#b23c26]" : "")}>{l.text}</span>
        </li>
      ))}
    </ol>
  );
};

/** The mail drawn again for its person. */
const DrawnMail: FC<{ sendId: string }> = async ({ sendId }) => {
  const res = await getSentMail(sendId);
  if (res.error || !res.data) return <ErrorBox>The mail couldn&apos;t be drawn: {res.error ?? "no answer."}</ErrorBox>;
  const v = res.data;
  if (v.templateMissing) return <Notice tone="warn">Its template was deleted, so the mail can&apos;t be shown. Subject: “{v.subject}”.</Notice>;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-gray-500">
        Subject <span className="font-semibold text-gray-900">{v.subject}</span>
        {v.send.templateId ? (
          <>
            {" · "}
            <Link href={`/heroshima/outreach/templates/${v.send.templateId}`} className="font-semibold hover:underline">
              {v.send.templateName ?? "Template"}
            </Link>
          </>
        ) : null}
        {v.offer ? ` · offer ${v.offer.discountLabel}${v.offer.code ? `, code ${v.offer.code}` : ""}` : ""}
      </p>
      {v.templateEditedAfter ? <Notice tone="warn">The template was edited after this mail went out, so what they got may differ a little.</Notice> : null}
      <iframe title={`Mail: ${v.subject}`} srcDoc={v.html} sandbox="allow-popups allow-popups-to-escape-sandbox" className="h-[560px] w-full rounded-md border border-gray-200 bg-white" />
    </div>
  );
};

/* ---------------------------------------------------------------------------------------- people */

/** The list's one row look: a hairline between rows, lime when open. */
const rowLook = (on: boolean) => cn("flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3", on ? "bg-[#f7fbe0]" : "hover:bg-gray-50");

const PEOPLE_LABELS: Record<PeopleFilter, string> = { all: "Everyone", active: "In it now", done: "Finished", exited: "Left early", holdout: "Never mailed", goal: "Reached the goal", failed: "Failed" };

export const PeopleView: FC<{ ctx: Ctx }> = async ({ ctx }) => {
  const { base, p, playbook, stats, stepName, mailName } = ctx;
  const res = await getPlaybookPeople(playbook.id, { status: p.status, q: p.q, stepId: p.step, page: p.page });
  if (res.error || !res.data) return <ErrorBox>The people couldn&apos;t be loaded: {res.error ?? "no answer from the backend."}</ErrorBox>;
  const data = res.data;
  const steps = playbook.steps ?? [];

  const list = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold">
          {p.step ? `At ${stepName(p.step)} now` : PEOPLE_LABELS[p.status]} <span className="font-normal tabular-nums text-gray-500">{n(data.total)}</span>
        </h2>
        <SearchBox base={base} p={p} placeholder="Email or name" />
      </div>
      {data.rows.length ? (
        <ul className="divide-y divide-gray-200 overflow-hidden rounded-md border border-gray-200 bg-white">
          {data.rows.map((r) => {
            const s = shortState(r, steps, stepName);
            const on = p.run === r.runId;
            return (
              <li key={r.runId}>
                <Link href={hrefFor(base, p, { run: on ? "" : r.runId, send: "" })} scroll={false} aria-current={on ? "true" : undefined} className={rowLook(on)}>
                  <span className="min-w-0 flex-1 basis-40 truncate text-sm font-semibold" title={r.email ?? undefined}>
                    {r.name || r.email || "Unknown"}
                  </span>
                  <MailDots steps={steps} person={r} />
                  <span className="flex min-w-0 flex-[2] basis-56 items-center gap-2 text-sm">
                    <span aria-hidden className={cn("h-2 w-2 flex-none rounded-full border", DOT[s.tone])} />
                    <span className="min-w-0 truncate">
                      {s.text}
                      {s.why ? <span className="text-gray-500"> · {s.why}</span> : null}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{p.q || p.step || p.status !== "all" ? "Nobody here." : "Nobody has entered this playbook yet."}</Empty>
      )}
      <Pager base={base} p={p} page={data.page} pages={data.pages} total={data.total} noun={data.total === 1 ? "person" : "people"} />
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <JourneyStrip
        steps={steps}
        stats={stats}
        counts={data.counts}
        mailName={mailName}
        picked={p.step || (p.status === "all" ? "" : p.status)}
        hrefOf={(stop) => hrefFor(base, p, { step: stop?.step ?? "", status: stop?.status ?? "all", q: "", page: 1, run: "", send: "" })}
      />
      <SideBySide list={list} detail={p.run ? <RunPanel ctx={ctx} runId={p.run} /> : null} />
    </div>
  );
};

const Section: FC<{ title: string; children: ReactNode; aside?: ReactNode }> = ({ title, children, aside }) => (
  <section className="border-t border-gray-200 pt-3">
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">{title}</h3>
      {aside}
    </div>
    {children}
  </section>
);

const enteredByText = (d: PlaybookRunDetail["run"]["enteredBy"]) => {
  if (!d) return "";
  const what = d.key ? d.key.replace(/[_.-]/g, " ") : d.kind;
  return `${what.charAt(0).toUpperCase()}${what.slice(1)}${d.kind && d.kind !== d.key ? ` (${d.kind})` : ""}`;
};

const upperFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** One stop of a person's story: a dot on the line, what happened, and when. */
const StoryLine: FC<{ at: string | Date | null; tone: Tone; last?: boolean; children: ReactNode }> = ({ at, tone, last, children }) => (
  <li className={cn("relative pl-6", !last && "pb-5")}>
    {last ? null : <span aria-hidden className="absolute bottom-0 left-[5px] top-3 w-px bg-gray-300" />}
    <span aria-hidden className={cn("absolute left-0 top-1 h-[11px] w-[11px] rounded-full border", DOT[tone])} />
    <div className="text-sm">{children}</div>
    <p className="text-xs tabular-nums text-gray-500">{shortWhen(at)}</p>
  </li>
);

/** A mail inside the story: its subject, how far it got, and the mail itself on request. */
const MailCard: FC<{ ctx: Ctx; m: SentMail }> = ({ ctx: { base, p }, m }) => {
  const st = mailState(m);
  const open = p.send === m.id;
  return (
    <div className="my-2 rounded-md border border-gray-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold">{m.subject || "(no subject)"}</p>
        <Chip tone={st.tone}>{st.label}</Chip>
      </div>
      {open ? (
        <div className="mt-3 flex flex-col gap-3">
          <MailEvents m={m} />
          <DrawnMail sendId={m.id} />
        </div>
      ) : null}
      <Link href={hrefFor(base, p, { send: open ? "" : m.id })} scroll={false} className="mt-1 inline-block text-xs font-semibold text-gray-700 hover:text-black hover:underline">
        {open ? "Hide the mail" : "See the mail"}
      </Link>
    </div>
  );
};

const RunPanel: FC<{ ctx: Ctx; runId: string }> = async ({ ctx, runId }) => {
  const { base, p, playbook, stepName } = ctx;
  const res = await getPlaybookRun(playbook.id, runId);
  const close = hrefFor(base, p, { run: "", send: "" });
  if (res.error || !res.data)
    return (
      <div className="flex items-start justify-between gap-2">
        <ErrorBox>This person couldn&apos;t be loaded: {res.error ?? "no answer."}</ErrorBox>
        <CloseLink href={close} />
      </div>
    );
  const d = res.data;
  const s = shortState(d.run, playbook.steps ?? [], stepName);
  const inIt = d.run.status === "active" || d.run.status === "waiting";
  const named = (id: string | null) => stepName(id, d.run.version);
  // One line a stop: a wait's start gives way to its end, and a mail held again to its last try.
  // A mail held right now is the last line, so its own try isn't said twice.
  const held = d.run.waitingFor?.kind === "deferred_send" ? d.run.stepId : null;
  const story = d.history.filter((h, i) => !(held && h.stepId === held && h.result.startsWith("deferred:")) && !d.history.slice(i + 1).some((l) => l.stepId === h.stepId && l.type === h.type && (h.type !== "send" || h.result.startsWith("deferred:"))));
  // Each mail is told where it went out; one with no line of its own follows at the end.
  const told = new Set<string>();
  const mailFor = (h: (typeof story)[number]) => {
    const m = h.type === "send" && h.result === "sent" ? d.sends.find((x) => x.stepId === h.stepId && !told.has(x.id)) : undefined;
    if (m) told.add(m.id);
    return m;
  };
  const lines = story.map((h) => ({ h, mail: mailFor(h) }));
  const rest = d.sends.filter((m) => !told.has(m.id));

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold">{d.person.name || d.person.email || "Unknown"}</h2>
          {d.person.name ? <p className="truncate text-sm text-gray-600">{d.person.email}</p> : null}
          <p className="mt-0.5 text-xs text-gray-500">
            {planLabel(d.person.plan)}
            {d.person.signedUpAt ? ` · signed up ${dateTime(d.person.signedUpAt)}` : ""}
            {d.person.deleted ? " · account deleted" : ""}
            {d.person.userId && !d.person.deleted ? (
              <>
                {" · "}
                <Link href={`/heroshima/users/${d.person.userId}`} className="font-semibold text-gray-700 hover:underline">
                  Account
                </Link>
              </>
            ) : null}
          </p>
        </div>
        <CloseLink href={close} />
      </header>

      <ol className="flex flex-col">
        {lines.map(({ h, mail }, i) => {
          const t = historyText(h, named);
          return (
            <StoryLine key={i} at={h.at} tone={t.tone} last={!inIt && !rest.length && i === lines.length - 1}>
              <span className={cn(t.tone === "red" && "text-[#b23c26]")}>{h.type === "enter" && h.result !== "holdout" ? `Entered: ${enteredByText(d.run.enteredBy) || "the trigger"}` : upperFirst(t.text)}</span>
              {mail ? <MailCard ctx={ctx} m={mail} /> : null}
            </StoryLine>
          );
        })}
        {rest.map((m, i) => (
          <StoryLine key={m.id} at={m.sentAt} tone="dark" last={!inIt && i === rest.length - 1}>
            {upperFirst(named(m.stepId)) || "Mail"}
            <MailCard ctx={ctx} m={m} />
          </StoryLine>
        ))}
        {inIt ? (
          <StoryLine at={d.run.waitingFor?.until ?? d.run.nextAt} tone="outline" last>
            <span className="font-semibold">{s.text}</span>
            {s.why ? <span className="text-gray-500"> · {s.why}</span> : null}
          </StoryLine>
        ) : null}
      </ol>

      {d.threads.length ? (
        <Section title="Replies">
          <ul className="flex flex-col gap-3">
            {d.threads.map((t) => (
              <li key={t.id}>
                <Link href={`/heroshima/outreach/inbox/${t.id}`} className="inline-flex items-center gap-0.5 text-sm font-semibold hover:underline">
                  {t.subject || "Conversation"} <ArrowUpRight className="h-3 w-3" aria-hidden />
                </Link>
                <ol className="mt-1 flex flex-col gap-1.5">
                  {t.messages.map((m) => (
                    <li key={m.id} className={cn("rounded px-2 py-1 text-xs", m.direction === "in" ? "border-l-2 border-black bg-gray-50" : "ml-6 bg-[#f7fbe0]")}>
                      <span className="block text-[11px] text-gray-500">
                        {m.direction === "in" ? "They wrote" : "You wrote"} · {dateTime(m.at)}
                      </span>
                      {m.text || <span className="text-gray-400">(no text yet)</span>}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {d.offers.length ? (
        <Section title="Offers">
          <ul className="flex flex-col gap-1 text-sm">
            {d.offers.map((o) => (
              <li key={o.id}>
                <span className="font-semibold">{o.discountLabel}</span>
                {o.code ? <span className="font-mono text-xs"> {o.code}</span> : null}
                <span className="text-xs text-gray-500">
                  {o.redeemedAt ? ` · used ${dateTime(o.redeemedAt)}${o.revenueCents ? `, ${money(o.revenueCents)}` : ""}` : o.clickedAt ? ` · opened ${dateTime(o.clickedAt)}, not used` : " · not used"}
                  {o.expiresAt ? ` · ends ${dateTime(o.expiresAt)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {d.conversions.length ? (
        <Section title="Goals">
          <ul className="flex flex-col gap-1 text-sm">
            {d.conversions.map((c, i) => (
              <li key={i}>
                <span className="font-semibold">{c.goal}</span>
                <span className="text-xs text-gray-500">
                  {" "}
                  · {dateTime(c.at)} · {c.mode === "credited" ? "credited to the mail" : "the mail helped"}
                  {c.valueCents ? ` · ${money(c.valueCents)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {d.feedback.length ? (
        <Section title="Feedback">
          <ul className="flex flex-col gap-1 text-sm">
            {d.feedback.map((f, i) => (
              <li key={i}>
                <span className="font-semibold">{f.kind === "unsubscribe_reason" ? (UNSUBSCRIBE_REASON_LABELS[f.answer] ?? f.answer) : f.answer}</span>
                {f.comment ? <span className="block text-xs text-gray-600">“{f.comment}”</span> : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {d.otherRuns.length ? (
        <Section title="Other times in this playbook">
          <ul className="flex flex-col gap-1 text-sm">
            {d.otherRuns.map((o) => (
              <li key={o.runId}>
                <Link href={hrefFor(base, p, { run: o.runId, send: "" })} scroll={false} className="font-semibold hover:underline">
                  {dateTime(o.enteredAt)}
                </Link>
                <span className="text-xs text-gray-500"> · {o.status === "holdout" ? "holdout" : exitText(o.exitedReason) || o.status}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------------------------------ mails */

const OUTCOME_LABELS: Record<SendOutcome, string> = {
  all: "Every mail",
  opened: "Opened",
  not_opened: "Not opened",
  clicked: "Clicked",
  replied: "Replied",
  unsubscribed: "Unsubscribed",
  bounced: "Bounced",
  failed: "Failed",
};

/** The outcomes worth a button; the rest still open from a link. */
const MAIN_OUTCOMES: SendOutcome[] = ["all", "opened", "not_opened", "clicked", "replied"];

export const MailsView: FC<{ ctx: Ctx }> = async ({ ctx }) => {
  const { base, p, playbook, stats, stepName, longName, mailName } = ctx;
  const res = await getPlaybookSends(playbook.id, { outcome: p.outcome, q: p.q, stepId: p.step, page: p.page });
  if (res.error || !res.data) return <ErrorBox>The mails couldn&apos;t be loaded: {res.error ?? "no answer from the backend."}</ErrorBox>;
  const data = res.data;
  const mails = (playbook.steps ?? []).filter((s) => s.type === "send").map((s) => ({ id: s.id, stats: stats.find((x) => x.stepId === s.id) }));
  const clear = { page: 1, run: "", send: "" };
  const open = data.rows.find((r) => r.id === p.send) ?? null;

  const list = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {MAIN_OUTCOMES.concat(MAIN_OUTCOMES.includes(p.outcome) ? [] : [p.outcome]).map((o) => (
            <FilterChip key={o} href={hrefFor(base, p, { ...clear, outcome: o })} on={p.outcome === o} label={OUTCOME_LABELS[o]} />
          ))}
        </div>
        <SearchBox base={base} p={p} placeholder="Email" />
      </div>
      {data.rows.length ? (
        <ul className="divide-y divide-gray-200 overflow-hidden rounded-md border border-gray-200 bg-white">
          {data.rows.map((m) => {
            const st = mailState(m);
            const on = p.send === m.id;
            return (
              <li key={m.id}>
                <Link href={hrefFor(base, p, { send: on ? "" : m.id })} scroll={false} aria-current={on ? "true" : undefined} className={rowLook(on)}>
                  <span className="min-w-0 flex-1 basis-40 truncate text-sm font-semibold" title={m.email}>
                    {m.name || m.email}
                  </span>
                  <span className="text-sm text-gray-500">{stepName(m.stepId, m.version)}</span>
                  <span className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-sm">
                    <span aria-hidden className={cn("h-2 w-2 flex-none rounded-full border", DOT[st.tone])} />
                    <span className="min-w-0 truncate">
                      {st.label}
                      {m.reply ? <span className="text-gray-500"> · “{m.reply}”</span> : null}
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-gray-500">{shortWhen(m.sentAt)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{p.q || p.step || p.outcome !== "all" ? "No mail matches." : "This playbook hasn't sent any mail yet."}</Empty>
      )}
      <Pager base={base} p={p} page={data.page} pages={data.pages} total={data.total} noun={data.total === 1 ? "mail" : "mails"} />
    </div>
  );

  const detail = p.send ? (
    <div className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold">{open?.subject || "Mail"}</h2>
          {open ? (
            <p className="text-xs text-gray-500">
              To {open.name ? `${open.name}, ` : ""}
              {open.email} · {stepName(open.stepId, open.version)}
              {open.runId ? (
                <>
                  {" · "}
                  <Link href={hrefFor(base, { ...p, status: "all", outcome: "all", q: "", step: "", page: 1 }, { view: "people", run: open.runId, send: "" })} scroll={false} className="font-semibold text-gray-700 hover:underline">
                    Their whole story
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <CloseLink href={hrefFor(base, p, { send: "" })} />
      </header>
      {open ? <MailEvents m={open} /> : null}
      <DrawnMail sendId={p.send} />
    </div>
  ) : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Each mail and what it led to; pressing one keeps only its sends. */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {mails.map((m) => {
          const on = p.step === m.id;
          return (
            <Link
              key={m.id}
              href={hrefFor(base, p, { ...clear, step: on ? "" : m.id })}
              scroll={false}
              aria-current={on ? "true" : undefined}
              className={cn("flex flex-col gap-3 rounded-md p-4", on ? "bg-[#f7fbe0] br-shadow" : "bg-white br-plain-press")}>
              <span className="truncate text-sm" title={longName(m.id)}>
                <strong>{stepName(m.id)}</strong> <span className="text-gray-500">{mailName(m.id)}</span>
              </span>
              <MailTrack
                points={[
                  { label: "sent", value: num(m.stats?.sent) },
                  { label: "opened", value: num(m.stats?.opened) },
                  { label: "clicked", value: num(m.stats?.clicked) },
                  { label: "goal", value: num(m.stats?.converted) },
                ]}
              />
            </Link>
          );
        })}
      </div>
      <SideBySide list={list} detail={detail} />
    </div>
  );
};

/* ---------------------------------------------------------------------------------------- results */

type Holdout = { people: number; reachedGoal: number; rate: number; mailed: { people: number; reachedGoal: number; rate: number } };
const holdoutOf = (h: unknown): Holdout | null => {
  if (!h || typeof h !== "object") return null;
  const o = h as Partial<Holdout>;
  return { people: num(o.people), reachedGoal: num(o.reachedGoal), rate: num(o.rate), mailed: { people: num(o.mailed?.people), reachedGoal: num(o.mailed?.reachedGoal), rate: num(o.mailed?.rate) } };
};

export const ResultsView: FC<{ playbook: MailPlaybook; report: PlaybookReport | null; reportError?: string; stepName: Ctx["longName"] }> = ({ playbook, report, reportError, stepName }) => {
  if (!report) return <ErrorBox>The numbers couldn&apos;t be loaded: {reportError ?? "no answer from the backend."}</ErrorBox>;
  const t = { ...EMPTY_TOTALS, ...report.totals } as typeof EMPTY_TOTALS;
  const h = holdoutOf(report.holdout);
  const goal = playbook.goal?.type && playbook.goal.type !== "none";
  const sendSteps = report.steps.map((s, i) => ({ ...s, n: i + 1 })).filter((s) => s.type === "send" || num(s.sent) > 0);
  const lift = h && h.people > 0 ? h.mailed.rate - h.rate : null;

  return (
    <div className="flex flex-col gap-5">
      {/* The whole story in one line; everything finer is folded underneath. */}
      <MailTrack
        big
        points={[
          { label: "mails sent", value: t.sent },
          { label: "opened (estimate)", value: t.opened },
          { label: "clicked", value: t.clicked },
          { label: "replied", value: t.replied },
          { label: "reached the goal", value: num(t.converted) },
          { label: "revenue", value: num(t.revenueCents), text: money(num(t.revenueCents)) },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Panel title="Mail by mail" className="lg:col-span-2">
          <HBars
            label="Each mail: sent, opened, clicked and converted"
            series={[
              { key: "sent", label: "Sent", color: METRIC.sent },
              { key: "opened", label: "Opened (estimate)", color: METRIC.opened },
              { key: "clicked", label: "Clicked", color: METRIC.clicked },
              { key: "converted", label: "Reached the goal", color: METRIC.converted },
            ]}
            rows={sendSteps.map((s) => ({
              key: s.stepId,
              label: stepName(s.stepId) || `${s.n}. ${s.label || "Send"}`,
              values: [num(s.sent), num(s.opened), num(s.clicked), num(s.converted)],
            }))}
            empty="No mail sent from this playbook yet."
          />
        </Panel>
        <Panel title="Do the mails help?">
          {!goal ? (
            <p className="text-sm text-gray-500">Set a goal under Edit rules to compare mailed people with the holdout.</p>
          ) : !h || !h.people ? (
            <p className="text-sm text-gray-500">{playbook.holdoutPercent ? "Nobody is in the holdout yet." : "No holdout: everyone is mailed, so there is nothing to compare with."}</p>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              <p>
                <strong className="tabular-nums">{pct(h.mailed.rate, 0)}</strong> of mailed people reached the goal{" "}
                <span className="text-xs text-gray-500">
                  ({n(h.mailed.reachedGoal)} of {n(h.mailed.people)})
                </span>
              </p>
              <p>
                <strong className="tabular-nums">{pct(h.rate, 0)}</strong> of the holdout did, with no mail{" "}
                <span className="text-xs text-gray-500">
                  ({n(h.reachedGoal)} of {n(h.people)})
                </span>
              </p>
              <p className="border-t border-gray-100 pt-2">
                {lift === null ? null : lift > 0 ? (
                  <>
                    The mails add <strong>{pct(lift, 0)}</strong> points.
                  </>
                ) : lift < 0 ? (
                  <>
                    The holdout does <strong>{pct(-lift, 0)}</strong> points better so far.
                  </>
                ) : (
                  "No difference yet."
                )}
                {h.people < 30 ? <span className="block text-xs text-gray-500">Too few people for a sure answer yet.</span> : null}
              </p>
            </div>
          )}
        </Panel>
      </div>

      <details className="group">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-bold br-plain-press [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" aria-hidden />
          Everything else
        </summary>
        <div className="mt-4 flex flex-col gap-4">
        {report.daily ? (
          <Panel title="Last 30 days">
            <TimeSeries
              label="People entering this playbook, mails sent and goals reached a day, last 30 days"
              height={200}
              x={report.daily.map((d) => d.day)}
              series={[
                { key: "entered", label: "Entered", color: CONTEXT, values: report.daily.map((d) => num(d.entered)) },
                { key: "sent", label: "Mails sent", short: "Sent", color: METRIC.sent, values: report.daily.map((d) => num(d.sent)) },
                { key: "converted", label: "Reached the goal", short: "Goal", color: METRIC.converted, values: report.daily.map((d) => num(d.converted)) },
              ]}
              empty="Nobody entered in the last 30 days."
            />
          </Panel>
        ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="How it ended for people">
          <BarList rows={(report.exits ?? []).map((e) => ({ label: exitText(e.reason), value: e.count }))} empty="Nobody has left yet." />
        </Panel>
        <Panel title="Links clicked">
          <BarList rows={(report.links ?? []).map((l) => ({ label: shortLink(l.url), value: l.clicks, sub: `${n(l.people)} ${l.people === 1 ? "person" : "people"}` }))} empty="No clicks yet." />
        </Panel>
        <Panel title="Why people unsubscribed">
          <BarList rows={(report.reasons ?? []).map((r) => ({ label: UNSUBSCRIBE_REASON_LABELS[r.reason] ?? r.reason, value: r.count }))} empty="Nobody unsubscribed from these mails." />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Replies">
          {report.replies?.length ? (
            <ul className="flex flex-col">
              {report.replies.map((r, i) => (
                <li key={i} className="border-b border-gray-100 py-1.5 text-sm last:border-0">
                  <Link href={`/heroshima/outreach/inbox/${r.threadId}`} className="font-semibold hover:underline">
                    {r.email}
                  </Link>
                  <span className="text-xs text-gray-500"> · {dateTime(r.at)}</span>
                  {r.snippet ? <span className="block truncate text-xs text-gray-600">“{r.snippet}”</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">No replies yet.</p>
          )}
        </Panel>
        <Panel title="Feedback">
          <RatingsByMail rows={sendSteps.map((s) => ({ id: s.stepId, label: stepName(s.stepId) || `${s.n}. ${s.label || "Send"}`, answers: s.answers }))} />
          <FeedbackBlock feedback={report.feedback ?? null} />
        </Panel>
      </div>
        </div>
      </details>
    </div>
  );
};
