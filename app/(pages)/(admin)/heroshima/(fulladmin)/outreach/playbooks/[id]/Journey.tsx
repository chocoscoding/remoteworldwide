import type { FC, ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Clock, Flag, Gift, LogIn, LogOut, Mail, Split, Square, Tag, Trophy, Workflow } from "lucide-react";
import type { PeopleCounts, PlaybookPerson, PlaybookStepStats, Step } from "@/app/lib/mail/types";
import { n } from "@/app/components/mail/format";
import { waitText, type Tone } from "@/app/components/mail/playbook/activity";
import { cn } from "@/lib/utils";

// The playbook drawn as the journey people take: they enter, wait, get a mail, wait, and end one of
// three ways. Each stop says how many people are there now and opens them in the list underneath, so
// the journey is also the People view's only filter.

export const DOT: Record<Tone, string> = {
  lime: "border-black bg-[#e1f073]",
  dark: "border-black bg-black",
  gray: "border-gray-400 bg-gray-300",
  red: "border-[#b23c26] bg-[#b23c26]",
  amber: "border-[#6b5800] bg-[#f3cf4a]",
  outline: "border-gray-400 bg-white",
};

type Stop = { key: string; icon: ReactNode; title: string; note: string; here?: number; mail?: boolean; href?: string; on?: boolean };

const ICON = "h-3.5 w-3.5 flex-none";

/** One stop, a link when there is something to open. A mail is the big stop; the rest stay small. */
const StopBox: FC<{ stop: Stop }> = ({ stop }) => {
  const body = (
    <>
      <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-bold">
        {stop.icon}
        {stop.title}
        {stop.here ? (
          <span className={cn("ml-1 rounded-full px-1.5 text-[11px] tabular-nums leading-[18px]", stop.on ? "bg-white text-black" : "bg-[#e1f073] text-black")}>
            {n(stop.here)} here
          </span>
        ) : null}
      </span>
      <span className={cn("block max-w-[190px] truncate text-xs", stop.on ? "text-white/70" : "text-gray-500")}>{stop.note}</span>
    </>
  );
  const look = cn("block rounded-md px-3 py-2", stop.on ? "border border-black bg-black text-[#e1f073]" : stop.mail ? "bg-white br-shadow" : "bg-white br-plain");
  return stop.href ? (
    <Link href={stop.href} scroll={false} aria-current={stop.on ? "true" : undefined} className={cn(look, !stop.on && (stop.mail ? "br-shadow-press" : "br-plain-press"))}>
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  );
};

const stepStop = (s: Step, mailNo: number, mailName: string, stats: PlaybookStepStats | undefined): Omit<Stop, "href" | "on"> => {
  const here = Number(stats?.inStep) || 0;
  switch (s.type) {
    case "send":
      return { key: s.id, icon: <Mail className={ICON} aria-hidden />, title: `Mail ${mailNo}`, note: `${n(Number(stats?.sent) || 0)} sent · ${mailName}`, here, mail: true };
    case "wait":
      return { key: s.id, icon: <Clock className={ICON} aria-hidden />, title: waitText(s.hours), note: "wait", here };
    case "wait_for":
      return { key: s.id, icon: <Clock className={ICON} aria-hidden />, title: "Wait and see", note: `up to ${waitText(s.maxHours)}`, here };
    case "wait_offer":
      return { key: s.id, icon: <Clock className={ICON} aria-hidden />, title: "Offer ending", note: `${waitText(s.hoursBeforeExpiry)} before`, here };
    case "if":
      return { key: s.id, icon: <Split className={ICON} aria-hidden />, title: "Check", note: "people split here", here };
    case "tag":
      return { key: s.id, icon: <Tag className={ICON} aria-hidden />, title: "Tag", note: s.tag, here };
    case "credits":
      return { key: s.id, icon: <Gift className={ICON} aria-hidden />, title: `${s.amount} credits`, note: "given to them", here };
    case "playbook":
      return { key: s.id, icon: <Workflow className={ICON} aria-hidden />, title: "Start a playbook", note: mailName, here };
    default:
      return { key: s.id, icon: <Square className={ICON} aria-hidden />, title: "Stop", note: "journey ends", here };
  }
};

export const JourneyStrip: FC<{
  steps: Step[];
  stats: PlaybookStepStats[];
  counts: PeopleCounts;
  mailName: (stepId: string) => string;
  /** Which stop is picked: a step's id, or one of the ends. */
  picked: string;
  /** Opens a stop's people; "" shows everyone. */
  hrefOf: (stop: { step?: string; status?: "goal" | "done" | "exited" | "holdout" | "failed" } | null) => string;
}> = ({ steps, stats, counts, mailName, picked, hrefOf }) => {
  const byId = new Map(stats.map((s) => [s.stepId, s]));
  // A Stop at the very end says nothing the ends don't.
  const shown = steps.filter((s, i) => !(s.type === "stop" && i === steps.length - 1));
  const sends = steps.filter((s) => s.type === "send").map((s) => s.id);
  const stops: Stop[] = [
    { key: "all", icon: <LogIn className={ICON} aria-hidden />, title: "Entered", note: `${n(counts.all)} ${counts.all === 1 ? "person" : "people"}`, href: hrefOf(null), on: picked === "" },
    ...shown.map((s) => {
      const stop = stepStop(s, sends.indexOf(s.id) + 1, s.type === "send" || s.type === "playbook" ? mailName(s.id) : "", byId.get(s.id));
      const on = picked === s.id;
      return { ...stop, on, href: on ? hrefOf(null) : stop.here ? hrefOf({ step: s.id }) : undefined };
    }),
  ];
  const ends = [
    { key: "goal", title: "Reached the goal", count: counts.goal, icon: <Trophy className={ICON} aria-hidden /> },
    { key: "done", title: "Finished", count: counts.done, icon: <Flag className={ICON} aria-hidden /> },
    { key: "exited", title: "Left early", count: counts.exited, icon: <LogOut className={ICON} aria-hidden /> },
    { key: "failed", title: "Failed", count: counts.failed, icon: <Square className={ICON} aria-hidden /> },
    { key: "holdout", title: "Never mailed", count: counts.holdout, icon: <Square className={ICON} aria-hidden /> },
  ] as const;

  return (
    <nav aria-label="The journey" className="flex flex-wrap items-center gap-x-1.5 gap-y-3">
      {stops.map((s) => (
        <div key={s.key} className="flex items-center gap-1.5">
          <StopBox stop={s} />
          <ChevronRight className="h-4 w-4 flex-none text-gray-400" aria-hidden />
        </div>
      ))}
      <ul className="flex flex-col gap-0.5">
        {ends
          .filter((e) => e.count > 0 || e.key === "goal" || e.key === "done" || e.key === "exited")
          .map((e) => {
            const on = picked === e.key;
            const row = "flex items-center gap-1.5 rounded px-2 py-0.5 text-sm";
            const body = (
              <>
                {e.icon}
                <span className="font-semibold">{e.title}</span>
                <span className={cn("tabular-nums", on ? "text-white/70" : "text-gray-500")}>{n(e.count)}</span>
              </>
            );
            return (
              <li key={e.key}>
                {e.count || on ? (
                  <Link href={on ? hrefOf(null) : hrefOf({ status: e.key })} scroll={false} aria-current={on ? "true" : undefined} className={cn(row, on ? "bg-black text-[#e1f073]" : "hover:bg-gray-100")}>
                    {body}
                  </Link>
                ) : (
                  <span className={cn(row, "text-gray-400")}>{body}</span>
                )}
              </li>
            );
          })}
      </ul>
    </nav>
  );
};

/** How far one person got: a dot a mail, filled once it went out, amber while it is held. */
export const MailDots: FC<{ steps: Step[]; person: PlaybookPerson }> = ({ steps, person }) => {
  const sends = steps.filter((s) => s.type === "send").map((s) => s.id);
  if (!sends.length || person.status === "holdout") return null;
  const sent = Math.min(person.mail.sent, sends.length);
  const held = person.waitingFor?.kind === "deferred_send";
  return (
    <span className="flex items-center" role="img" aria-label={`${sent} of ${sends.length} mails sent${held ? ", the next one is held" : ""}`}>
      {sends.map((id, i) => (
        <span key={id} className="flex items-center">
          {i ? <span className={cn("h-px w-3", i < sent ? "bg-black" : "bg-gray-300")} /> : null}
          <span className={cn("h-2.5 w-2.5 rounded-full border", i < sent ? "border-black bg-[#e1f073]" : i === sent && held ? DOT.amber : "border-gray-300 bg-white")} />
        </span>
      ))}
    </span>
  );
};

/** What one mail (or all of them) led to, left to right, each with its share of the first. */
export const MailTrack: FC<{ points: Array<{ label: string; value: number; text?: string }>; big?: boolean }> = ({ points, big }) => {
  const first = points[0]?.value ?? 0;
  return (
    <ol className={cn("flex flex-wrap items-center gap-y-3", big ? "gap-x-3" : "gap-x-2")}>
      {points.map((p, i) => (
        <li key={p.label} className={cn("flex items-center", big ? "gap-3" : "gap-2")}>
          {i ? <ChevronRight className="h-4 w-4 flex-none text-gray-400" aria-hidden /> : null}
          <span className={cn(big && "min-w-[104px] rounded-md bg-white px-3 py-2 br-plain")}>
            <span className={cn("block font-bold tabular-nums", big ? "text-2xl" : "text-sm", !p.value && "text-gray-400")}>{p.text ?? n(p.value)}</span>
            <span className="block whitespace-nowrap text-xs text-gray-500">
              {p.label}
              {i && first && !p.text ? ` · ${Math.round((p.value / first) * 100)}%` : ""}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
};
