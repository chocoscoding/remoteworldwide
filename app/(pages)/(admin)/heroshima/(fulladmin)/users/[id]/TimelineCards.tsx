"use client";

import { useState, type FC, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, ClipboardCheck, FileText, LogIn, Mail, Monitor, MousePointerClick, PencilLine, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { TRACK_KIND_LABELS, dateTime, type TrackEventView, type TrackKind } from "@/app/lib/tracking/types";
import { MAIL_PREF_LABELS, shortLink, type MailCard, type MailStop } from "@/app/lib/mail/userMail";
import { KIND_STYLE, details } from "@/app/components/ADMIN/analytics/EventRow";

// The pieces of a person's timeline (Timeline.tsx): a card a mail, drawn as the three stops every mail
// has so they line up down the page, and a card a visit.

const clock = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();
/** The hour alone on the card's own day, with the date on any other. */
const when = (at: string, day: string) => (sameDay(at, day) ? clock(at) : `${new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${clock(at)}`);

const Tile: FC<{ className: string; children: ReactNode }> = ({ className, children }) => (
  <span aria-hidden className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-md border border-black", className)}>
    {children}
  </span>
);

type Dot = "done" | "read" | "good" | "bad" | "none";
const DOT: Record<Dot, string> = {
  done: "border-black bg-black",
  read: "border-[#1c3d6e] bg-[#9dbbe6]",
  good: "border-black bg-[#e1f073]",
  bad: "border-[#b23c26] bg-[#b23c26]",
  none: "border-gray-300 bg-white",
};

const Stop: FC<{ name: string; dot: Dot; stop: MailStop | null; day: string; first?: boolean }> = ({ name, dot, stop, day, first }) => (
  <li className="relative flex-1 text-center sm:w-[104px] sm:flex-none" title={stop?.at ? `${name} ${dateTime(stop.at)}` : undefined}>
    {first ? null : <span aria-hidden className={cn("absolute right-1/2 top-[7px] h-0.5 w-full", stop ? "bg-black" : "bg-gray-200")} />}
    <span aria-hidden className={cn("relative z-10 mx-auto block h-4 w-4 rounded-full border-2", DOT[dot])} />
    <span className={cn("mt-1 block text-xs", stop ? (dot === "bad" ? "font-bold text-[#b23c26]" : "font-bold") : "text-gray-400")}>
      {stop ? name : `Not ${name.toLowerCase()}`}
      {stop && stop.count > 1 ? <span className="ml-1 tabular-nums">×{stop.count}</span> : null}
    </span>
    <span className="block h-4 text-[11px] tabular-nums text-gray-500">{stop?.at ? when(stop.at, day) : null}</span>
  </li>
);

const OUT_NAME: Record<MailCard["out"]["type"], string> = { delivered: "Delivered", sent: "Sent", bounced: "Bounced", failed: "Failed", suppressed: "Blocked" };
const BAD_EXTRAS = new Set(["complained", "unsubscribed", "delivery_delayed"]);
const EXTRA_NAME: Record<string, string> = { visited: "Visited the site", replied: "Replied", received: "Replied", complained: "Marked as spam", delivery_delayed: "Delayed" };

/** The backend names an unsubscribe by its switch ("emailWeeklyDigest"); say the switch's own name. */
const inWords = (label: string) => label.replace(/^Unsubscribed from (\w+)$/, (whole, pref: string) => (MAIL_PREF_LABELS[pref] ? `Unsubscribed from ${MAIL_PREF_LABELS[pref]}` : whole));

/** One mail: what it was, the three stops, and under them what they pressed and what came of it. */
export const MailTile: FC<{ card: MailCard; subject?: string | null; from?: string | null }> = ({ card, subject, from }) => {
  const stray = !card.sendId;
  const lost = card.out.type !== "delivered" && card.out.type !== "sent";
  // The backend's own words are the title of a row with no mail behind it, so not a chip as well.
  const extras = stray ? [] : card.extras;
  return (
    <li className="rounded-lg bg-white p-3 br-plain">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <Tile className={card.clicked ? "bg-[#e1f073]" : "bg-white"}>
            <Mail className="h-4 w-4" />
          </Tile>
          <div className="min-w-0">
            <p className="break-words text-sm font-bold leading-5">{subject || card.subject || (stray && card.extras[0] ? inWords(card.extras[0].label) : "A mail")}</p>
            <p className="text-xs text-gray-500">{stray ? clock(card.at) : from}</p>
          </div>
        </div>
        {stray ? null : (
          <ol className="flex flex-none">
            <Stop first name={OUT_NAME[card.out.type]} dot={lost ? "bad" : "done"} stop={card.out} day={card.at} />
            {lost && !card.opened && !card.clicked ? (
              <li aria-hidden className="flex-[2] sm:w-[208px] sm:flex-none" />
            ) : (
              <>
                <Stop name="Opened" dot={card.opened ? "read" : "none"} stop={card.opened} day={card.at} />
                <Stop name="Clicked" dot={card.clicked ? "good" : "none"} stop={card.clicked} day={card.at} />
              </>
            )}
          </ol>
        )}
      </div>
      {card.links.length || extras.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5 border-t border-gray-100 pt-2 text-xs sm:ml-11">
          {card.links.map((l) => (
            <li key={l.url} title={l.url} className="flex max-w-full items-center gap-1 rounded bg-gray-100 px-2 py-1">
              <ArrowUpRight className="h-3 w-3 flex-none" aria-hidden />
              <span className="truncate">{shortLink(l.url)}</span>
              {l.count > 1 ? <span className="flex-none font-bold tabular-nums">×{l.count}</span> : null}
            </li>
          ))}
          {extras.map((s) => (
            <li
              key={s.label}
              title={s.at ? dateTime(s.at) : undefined}
              className={cn("rounded px-2 py-1 font-semibold", BAD_EXTRAS.has(s.type) ? "bg-[#fdeae6] text-[#b23c26]" : s.type === "converted" ? "bg-[#e1f073]" : "bg-[#e2ebf8] text-[#1c3d6e]")}>
              {EXTRA_NAME[s.type] ?? inWords(s.label)}
              {s.count > 1 ? ` ×${s.count}` : ""}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
};

const KIND_ICON: Record<TrackKind, ReactNode> = {
  page_view: <FileText className="h-3.5 w-3.5" />,
  click: <MousePointerClick className="h-3.5 w-3.5" />,
  submit: <ClipboardCheck className="h-3.5 w-3.5" />,
  api: <PencilLine className="h-3.5 w-3.5" />,
  session_start: <LogIn className="h-3.5 w-3.5" />,
  custom: <Zap className="h-3.5 w-3.5" />,
};

/**
 * One sitting on the site, newest first inside. Every action is laid out straight down however many
 * there are, never in a scroll box; its heading closes and opens it (owner, 2026-12-31).
 */
export const VisitTile: FC<{ events: TrackEventView[] }> = ({ events }) => {
  const [open, setOpen] = useState(true);
  const start = events[events.length - 1].at;
  const end = events[0].at;
  const minutes = Math.round((Date.parse(end) - Date.parse(start)) / 60_000);
  return (
    <li className="rounded-lg bg-white p-3 br-plain">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center gap-3 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-black">
        <Tile className="bg-black text-[#e1f073]">
          <Monitor className="h-4 w-4" />
        </Tile>
        <span className="min-w-0 text-sm font-bold leading-5">
          {events.every((e) => e.source === "extension") ? "In the extension" : "On the site"}
          <span className="block text-xs font-normal tabular-nums text-gray-500">
            {minutes ? `${clock(start)} to ${when(end, start)} · ${minutes} min` : clock(start)}
          </span>
        </span>
        <span className="ml-auto flex-none text-right text-lg font-bold leading-5 tabular-nums">
          {events.length}
          <span className="block text-[11px] font-normal text-gray-500">{events.length === 1 ? "action" : "actions"}</span>
        </span>
        <ChevronDown className={cn("h-5 w-5 flex-none transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open ? (
        <ol className="mt-2 border-t border-gray-100 pt-1 sm:ml-11">
          {events.map((e) => {
            const more = [e.kind !== "page_view" && e.path ? `on ${e.path}` : null, e.feature, ...details(e)].filter(Boolean).join(" · ");
            return (
              <li key={e.id} className="flex items-start gap-2.5 py-1.5 text-sm">
                <span title={TRACK_KIND_LABELS[e.kind]} className={cn("flex h-6 w-6 flex-none items-center justify-center rounded", KIND_STYLE[e.kind])}>
                  {KIND_ICON[e.kind]}
                  <span className="sr-only">{TRACK_KIND_LABELS[e.kind]}</span>
                </span>
                <span className="min-w-0 flex-1 break-words font-medium leading-6">
                  {e.name}
                  {more ? <span className="ml-2 text-xs font-normal text-gray-500">{more}</span> : null}
                </span>
                <time dateTime={e.at} title={dateTime(e.at)} className="flex-none text-xs leading-6 tabular-nums text-gray-500">
                  {clock(e.at)}
                </time>
              </li>
            );
          })}
        </ol>
      ) : null}
    </li>
  );
};
