import { STEP_LABELS, type MailTemplate, type PlaybookName, type PlaybookPerson, type SentMail, type Step } from "@/app/lib/mail/types";
import { dateTime, shortWhen } from "@/app/components/mail/format";

// Plain words for what happened in a playbook run: a person's state (where they are, or why they
// left), each history line the engine wrote, and each mail's furthest state. Shared by the playbook
// page's People and Mails views and the person drawer.

export type Tone = "lime" | "dark" | "gray" | "red" | "amber" | "outline";

export const waitText = (h: number) => (h % 24 === 0 && h >= 24 ? `${h / 24} ${h === 24 ? "day" : "days"}` : `${h} ${h === 1 ? "hour" : "hours"}`);

/**
 * Names a step the way the journey draws it: "Mail 2", "1 hour wait". `long` adds the mail's own
 * name, without the playbook's in front of it ("Mail 2 · Ask what stopped the purchase").
 */
export const stopNamer = (steps: Step[], templates: Pick<MailTemplate, "id" | "name">[], playbooks: PlaybookName[] = []) => {
  const templateName = new Map(templates.map((t) => [t.id, t.name]));
  const mailName = (stepId: string): string => {
    const s = steps.find((x) => x.id === stepId);
    if (s?.type === "playbook") return playbooks.find((p) => p.id === s.playbookId)?.name ?? "another playbook";
    const name = s?.type === "send" ? (templateName.get(s.templateId) ?? "") : "";
    return name.includes(": ") ? name.slice(name.indexOf(": ") + 2) : name;
  };
  const name = (stepId: string | null | undefined, version?: number | null): string => {
    if (!stepId) return "";
    const s = steps.find((x) => x.id === stepId);
    if (!s) return version ? `a step of version ${version}` : "a removed step";
    if (s.type === "send") return `Mail ${steps.filter((x) => x.type === "send").indexOf(s) + 1}`;
    if (s.type === "wait") return `${waitText(s.hours)} wait`;
    return s.type === "tag" ? `Tag “${s.tag}”` : s.type === "credits" ? `Give ${s.amount} credits` : STEP_LABELS[s.type];
  };
  return { name, mailName, long: (stepId: string) => [name(stepId), mailName(stepId)].filter(Boolean).join(" · ") };
};

/** The mail a person gets next from where they stand, or null when none follows. */
export const nextMail = (steps: Step[], stepId: string | null): string | null => {
  const from = steps.findIndex((s) => s.id === stepId);
  if (from < 0) return null;
  // Past a split, the next mail depends on the answer, so none is promised.
  for (const s of steps.slice(from)) {
    if (s.type === "send") return s.id;
    if (s.type === "if" || s.type === "wait_for" || s.type === "playbook" || s.type === "stop") return null;
  }
  return null;
};

/** One short line for the people list: what is next for them, or how it ended. */
export const shortState = (p: PlaybookPerson, steps: Step[], name: (id: string | null) => string): { text: string; why?: string; tone: Tone } => {
  if (p.status === "active" || p.status === "waiting") {
    const w = p.waitingFor;
    if (w?.kind === "deferred_send") return { text: `${name(p.stepId)} goes out ${shortWhen(w.until) || "later"}`, why: HELD_BECAUSE[w.reason ?? ""] ?? "held back", tone: "amber" };
    const next = nextMail(steps, p.stepId);
    if (next) return { text: `${name(next)} is next${p.nextAt ? `, ${shortWhen(p.nextAt)}` : ""}`, tone: "lime" };
    return { text: `${name(p.stepId) || "Starting"}${p.nextAt ? ` until ${shortWhen(p.nextAt)}` : ""}`, tone: "lime" };
  }
  const s = personState(p, name);
  return p.status === "done" ? { text: "Finished", tone: "gray" } : p.status === "exited" && p.exitedReason !== "goal" ? { text: "Left early", why: s.line, tone: s.tone } : p.status === "failed" ? { text: "Failed", why: s.line, tone: "red" } : { text: s.chip, tone: s.tone };
};

const HELD_BECAUSE: Record<string, string> = { cap: "over the mail limit", quiet: "it is night there", paused: "sending is paused" };

const SKIP_REASONS: Record<string, string> = {
  pref: "they switched off offers emails",
  suppressed: "their address is blocked (bounced, complained or unsubscribed before)",
  unverified: "their email isn't verified",
  no_email: "they have no email address",
  deleting: "their account is being deleted",
  paused: "all mail sending was paused",
  cap: "they were over the mail limit",
  quiet: "it was their quiet hours",
};

const DEFER_REASONS: Record<string, string> = {
  cap: "over the daily or weekly mail limit",
  quiet: "quiet hours",
  paused: "mail sending is paused",
};

const EXIT_REASONS: Record<string, string> = {
  goal: "Reached the goal",
  done: "Went through every step",
  stop: "Reached a Stop step",
  user_gone: "Their account is gone",
  plan_changed: "Their plan changed, so it no longer fits them",
  no_email: "No email address",
  offer_refused: "No offer could be given (they already pay or had one)",
  template_missing: "The mail's template is missing",
  send_failed: "The mail failed to send",
  definition_missing: "The playbook version is missing",
  step_loop: "The steps went round in a loop",
  unknown_step: "A step type wasn't recognised",
  bad_wait_for: "A Wait for step is set up wrong",
};

/** Why a run ended, in words. */
export const exitText = (reason: string | null | undefined): string => {
  if (!reason) return "";
  if (EXIT_REASONS[reason]) return EXIT_REASONS[reason];
  if (reason.startsWith("skipped_")) {
    const why = reason.slice("skipped_".length);
    return `Not mailed: ${SKIP_REASONS[why] ?? why.replace(/_/g, " ")}`;
  }
  if (reason.startsWith("missing_step_")) return "A step it jumps to is missing";
  return reason.replace(/_/g, " ");
};

/** A person's state: a short chip and one line saying where they are or why they left. */
export const personState = (p: PlaybookPerson, stepName: (id: string | null, v?: number | null) => string): { chip: string; tone: Tone; line: string } => {
  switch (p.status) {
    case "holdout":
      return { chip: "Holdout", tone: "outline", line: "Kept back at random and never mailed, to measure what the mails add" };
    case "active":
    case "waiting": {
      const at = stepName(p.stepId, p.version);
      const w = p.waitingFor;
      if (w?.kind === "deferred_send") {
        return { chip: "Mail held", tone: "amber", line: `${at}: held back (${DEFER_REASONS[w.reason ?? ""] ?? w.reason ?? "a limit"})${w.until ? `, tries again ${dateTime(w.until)}` : ""}` };
      }
      if (p.stepType === "wait_for" && w) return { chip: "In it now", tone: "lime", line: `${at}${w.until ? ` until ${dateTime(w.until)}` : ""}` };
      return { chip: "In it now", tone: "lime", line: `${at || "Starting"}${p.nextAt ? ` · next move ${dateTime(p.nextAt)}` : ""}` };
    }
    case "done":
      return { chip: "Finished", tone: "gray", line: exitText(p.exitedReason) || "Went through every step" };
    case "exited":
      return p.exitedReason === "goal"
        ? { chip: "Reached the goal", tone: "dark", line: "Left the playbook because they reached its goal" }
        : { chip: "Left early", tone: p.exitedReason?.startsWith("skipped_") ? "amber" : "gray", line: exitText(p.exitedReason) };
    case "failed":
      return { chip: "Failed", tone: "red", line: exitText(p.exitedReason) || "Something went wrong" };
    default:
      return { chip: p.status, tone: "gray", line: "" };
  }
};

const untilOf = (result: string) => {
  const m = /until (\S+)/.exec(result);
  return m ? dateTime(m[1], m[1]) : "";
};

/** One line of a run's history in words. `offer` lines carry JSON. */
export const historyText = (h: { type: string; result: string; stepId: string }, stepName: (id: string | null) => string): { text: string; tone: Tone } => {
  const at = stepName(h.stepId);
  const r = h.result;
  switch (h.type) {
    case "enter":
      return r === "holdout" ? { text: "Entered, picked for the holdout: will never be mailed", tone: "outline" } : { text: "Entered the playbook", tone: "lime" };
    case "wait":
      return r === "done" ? { text: `${at} over`, tone: "gray" } : { text: `${at}: waiting until ${untilOf(r)}`, tone: "gray" };
    case "wait_for":
      if (r === "matched") return { text: `${at}: it happened, moving on`, tone: "lime" };
      if (r === "timeout") return { text: `${at}: didn't happen in time`, tone: "gray" };
      return { text: `${at}: waiting for ${r.split(" ")[0]} until ${untilOf(r)}`, tone: "gray" };
    case "wait_offer":
      if (r === "no_offer") return { text: `${at}: no offer to wait on`, tone: "gray" };
      if (r === "due" || r === "done") return { text: `${at}: offer about to expire, moving on`, tone: "gray" };
      return { text: `${at}: waiting until ${untilOf(r)}`, tone: "gray" };
    case "send":
      if (r === "sent") return { text: `${at} sent`, tone: "dark" };
      if (r === "holdout") return { text: `${at}: not sent (holdout)`, tone: "outline" };
      if (r === "offer_refused") return { text: `${at}: not sent, no offer could be given`, tone: "amber" };
      if (r.startsWith("deferred:")) return { text: `${at}: held back, ${DEFER_REASONS[r.slice(9)] ?? r.slice(9)}`, tone: "amber" };
      if (r.startsWith("skipped:")) return { text: `${at}: not sent, ${SKIP_REASONS[r.slice(8)] ?? r.slice(8)}`, tone: "amber" };
      if (r.startsWith("failed:")) return { text: `${at}: failed to send (${r.slice(7)})`, tone: "red" };
      return { text: `${at}: ${r}`, tone: "gray" };
    case "if":
      return { text: `${at}: ${r === "then" ? "yes" : "no"}`, tone: "gray" };
    case "tag":
      return { text: r === "holdout" ? `${at}: skipped (holdout)` : r === "no_account" ? `${at}: skipped, no account` : `${at}: tagged “${r}”`, tone: "gray" };
    case "credits":
      if (r.startsWith("given:")) return { text: `Got ${r.slice(6)} extra credits`, tone: "lime" };
      if (r === "holdout") return { text: `${at}: not given (holdout)`, tone: "outline" };
      return { text: `${at}: not given, ${r === "refused:paying" ? "they pay for a plan" : r === "no_account" ? "no account" : "they have had their share"}`, tone: "amber" };
    case "playbook":
      return { text: `${at}: ${r === "started" ? "started" : r === "holdout" ? "not started (holdout)" : "not started, its rules kept them out"}`, tone: r === "started" ? "lime" : "gray" };
    case "stop":
      return { text: `${at}: stopped here`, tone: "gray" };
    case "goal":
      return { text: "Reached the goal", tone: "dark" };
    case "offer": {
      try {
        const o = JSON.parse(r) as { code?: string; discountLabel?: string; expiresAt?: string; holdout?: boolean };
        return { text: `Offer ${o.discountLabel ?? ""}${o.code ? ` (code ${o.code})` : ""}${o.expiresAt ? `, ends ${dateTime(o.expiresAt)}` : ""}${o.holdout ? ", holdout" : ""}`, tone: "lime" };
      } catch {
        return { text: "Offer given", tone: "lime" };
      }
    }
    case "error":
      return { text: `Error: ${r}`, tone: "red" };
    case "note":
      // A hand-made change to the run (for example taken out of the holdout), written as it reads.
      return { text: r, tone: "dark" };
    default:
      return { text: `${at ? `${at}: ` : ""}${h.type} ${r}`.trim(), tone: "gray" };
  }
};

const MAIL_STATE: Record<string, { label: string; tone: Tone }> = {
  queued: { label: "Queued", tone: "gray" },
  sent: { label: "Sent", tone: "gray" },
  delivered: { label: "Delivered", tone: "gray" },
  opened: { label: "Opened", tone: "amber" },
  clicked: { label: "Clicked", tone: "lime" },
  replied: { label: "Replied", tone: "dark" },
  unsubscribed: { label: "Unsubscribed", tone: "red" },
  bounced: { label: "Bounced", tone: "red" },
  complained: { label: "Marked as spam", tone: "red" },
  failed: { label: "Failed", tone: "red" },
};

export const mailState = (m: Pick<SentMail, "status">) => MAIL_STATE[m.status] ?? { label: m.status, tone: "gray" as Tone };

export const PLAN_LABEL: Record<string, string> = { free: "Free", basic: "Basic", pro: "Pro", ultra: "Ultra" };
export const planLabel = (plan: string | null | undefined) => (plan ? (PLAN_LABEL[plan] ?? plan) : "No account");
