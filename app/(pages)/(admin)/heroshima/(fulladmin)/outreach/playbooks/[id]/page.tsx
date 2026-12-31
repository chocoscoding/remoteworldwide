import { Fragment, type FC } from "react";
import { notFound } from "next/navigation";
import { getMailSettings, getPlaybook, getPlaybookReport, listAudiences, listMailActions, listOffers, listPlaybooks, listTemplates } from "@/libs/mail-admin";
import { DEFAULT_SETTINGS, type MailPlaybook, type PlaybookReport } from "@/app/lib/mail/types";
import MailShell from "@/app/components/mail/MailShell";
import { ErrorBox } from "@/app/components/mail/ui";
import { n, pct, ratio } from "@/app/components/mail/format";
import PlaybookEditor from "./PlaybookEditor";
import { MailsView, PeopleView, ResultsView, ViewTabs, activityParams, makeCtx } from "./Activity";

// One playbook: the editor (its name as the title, the rules sentence, the flow of step cards, the
// inspector). Once people have entered, the playbook's numbers are one quiet line under the rules.
// A saved playbook has four views under it (?view=): Flow (the editor), People (everyone who entered
// and each person's story), Mails (every mail sent, drawn again) and Results (the charts).
// /playbooks/new starts an empty draft.
export const dynamic = "force-dynamic";
export const metadata = { title: "Outreach playbook", robots: { index: false, follow: false } };

const BACK = { href: "/heroshima/outreach/playbooks", label: "Playbooks" };

/** The report's holdout, whatever shape it comes in: people kept back and how many reached the goal. */
const holdoutOf = (h: unknown): { people: number; converted: number } | null => {
  if (!h || typeof h !== "object") return null;
  const o = h as Record<string, unknown>;
  const people = Number(o.people ?? o.count ?? 0) || 0;
  const converted = Number(o.reachedGoal ?? o.converted ?? o.upgraded ?? o.goal ?? 0) || 0;
  return people ? { people, converted } : null;
};

const Figure: FC<{ value: number; label: string; hint?: string; extra?: string }> = ({ value, label, hint, extra }) => (
  <span className="whitespace-nowrap" title={hint}>
    <strong className="font-semibold tabular-nums text-gray-900">{n(value)}</strong> {label}
    {extra ? <span className="text-xs text-gray-400"> {extra}</span> : null}
  </span>
);

/** The playbook's people so far: the counts, the goal and holdout figures, and the report's days and steps. */
const peopleSoFar = (playbook: MailPlaybook, report: PlaybookReport | null) => {
  const c = playbook.counts;
  const fromSteps = (report?.steps ?? []).reduce((sum, s) => sum + (Number(s.inStep) || 0) + (Number(s.sent) || 0), 0);
  const fromDays = (report?.daily ?? []).reduce((sum, d) => sum + (Number(d.entered) || 0), 0);
  return (
    (c?.active ?? 0) +
    (c?.done ?? 0) +
    (c?.exited ?? 0) +
    (c?.holdout ?? 0) +
    (Number(report?.totals?.converted ?? 0) || 0) +
    (holdoutOf(report?.holdout)?.people ?? 0) +
    fromSteps +
    fromDays
  );
};

/** The five numbers in one quiet line (the charts are the Results view). */
const NumbersLine: FC<{ playbook: MailPlaybook; report: PlaybookReport | null }> = ({ playbook, report }) => {
  const counts = playbook.counts;
  const holdout = holdoutOf(report?.holdout);
  const goalReached = Number(report?.totals?.converted ?? 0) || 0;
  const holdoutPeople = counts?.holdout ?? holdout?.people ?? 0;
  const figures = [
    <Figure key="active" value={counts?.active ?? 0} label="in it now" />,
    <Figure key="done" value={counts?.done ?? 0} label="finished" />,
    <Figure key="exited" value={counts?.exited ?? 0} label="left early" hint="Goal met or rules" />,
    <Figure key="goal" value={goalReached} label="reached the goal" />,
    <Figure
      key="holdout"
      value={holdoutPeople}
      label="holdout"
      extra={holdout ? `(${n(holdout.converted)} reached the goal, ${pct(ratio(holdout.converted, holdout.people), 0)})` : `(${playbook.holdoutPercent}% kept back)`}
    />,
  ];
  // Inline, with each dot kept on its figure's line, so a wrapped line never starts with a dot.
  const line = (
    <span className="min-w-0 text-sm text-gray-500">
      {figures.map((f, i) => (
        <Fragment key={i}>
          {i ? " " : null}
          <span className="whitespace-nowrap">
            {f}
            {i < figures.length - 1 ? (
              <span aria-hidden className="text-gray-300">
                {" "}·
              </span>
            ) : null}
          </span>
        </Fragment>
      ))}
    </span>
  );

  return <div className="py-0.5">{line}</div>;
};

const Page = async ({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) => {
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !/^[a-f\d]{24}$/i.test(id)) notFound();
  const p = activityParams(await searchParams);

  const [playbookRes, reportRes, templates, offers, actions, audiences, playbooks, settings] = await Promise.all([
    isNew ? null : getPlaybook(id),
    isNew ? null : getPlaybookReport(id),
    listTemplates(),
    listOffers(),
    listMailActions(),
    listAudiences(),
    listPlaybooks(),
    getMailSettings(),
  ]);

  if (playbookRes && (playbookRes.error || !playbookRes.data)) {
    return (
      <MailShell title="Playbook" back={BACK}>
        <ErrorBox>This playbook couldn&apos;t be loaded: {playbookRes.error ?? "no answer from the backend."}</ErrorBox>
      </MailShell>
    );
  }
  const playbook: MailPlaybook | null = playbookRes?.data ?? null;
  const report: PlaybookReport | null = reportRes?.data ?? null;
  const failures = [templates.error && "templates", offers.error && "offers", actions.error && "triggers", audiences.error && "audiences", playbooks.error && "playbooks"].filter(Boolean);

  const names = (playbooks.data ?? []).map(({ id, name, status }) => ({ id, name, status }));
  const base = `/heroshima/outreach/playbooks/${id}`;
  const view = playbook ? p.view : "flow";
  const ctx = playbook ? makeCtx(base, p, playbook, templates.data ?? [], report?.steps ?? [], names) : null;
  const people = playbook ? peopleSoFar(playbook, report) : 0;
  const counts = playbook?.counts;
  const runs = (counts?.active ?? 0) + (counts?.done ?? 0) + (counts?.exited ?? 0) + (counts?.holdout ?? 0) + ((counts as { failed?: number } | undefined)?.failed ?? 0);
  const mails = Number(report?.totals?.sent ?? 0) || 0;

  return (
    // The editor's name field is the title here, edited in place.
    <MailShell back={BACK}>
      {failures.length ? <ErrorBox className="mb-4">Some lists couldn&apos;t be loaded: {failures.join(", ")}.</ErrorBox> : null}
      {reportRes?.error && view === "flow" ? <ErrorBox className="mb-4">The step numbers couldn&apos;t be loaded: {reportRes.error}</ErrorBox> : null}

      <PlaybookEditor
        playbook={playbook}
        templates={templates.data ?? []}
        offers={offers.data ?? []}
        actions={actions.data ?? []}
        audiences={audiences.data ?? []}
        playbooks={names}
        maxDiscountPercent={settings.data?.maxDiscountPercent ?? DEFAULT_SETTINGS.maxDiscountPercent}
        stats={report?.steps ?? []}
        numbers={playbook && people > 0 && view === "flow" ? <NumbersLine playbook={playbook} report={report} /> : undefined}
        tabs={playbook ? <ViewTabs base={base} p={{ ...p, view }} people={runs} mails={mails} /> : undefined}
        flowHidden={view !== "flow"}
      />

      {ctx && view !== "flow" ? (
        <div className="mt-4 pb-8">
          {view === "people" ? <PeopleView ctx={ctx} /> : null}
          {view === "mails" ? <MailsView ctx={ctx} /> : null}
          {view === "results" && playbook ? <ResultsView playbook={playbook} report={report} reportError={reportRes?.error} stepName={ctx.longName} /> : null}
        </div>
      ) : null}
    </MailShell>
  );
};

export default Page;
