"use client";

import { useEffect, useEffectEvent, useRef, useState, useTransition, type FC } from "react";
import { LoaderCircle } from "lucide-react";
import { getUserEvents, getUserMailEvents } from "@/libs/analytics-admin";
import { EXTENSION_FILTER, type EventPage, type TrackEventView } from "@/app/lib/tracking/types";
import { visitsOf } from "@/app/lib/tracking/visits";
import { MAIL_FILTER, mailCards, type MailCard, type MailTimelinePage, type MailTimelineRow } from "@/app/lib/mail/userMail";
import { MailTile, VisitTile } from "./TimelineCards";

type Item = { key: string; at: string } & ({ source: "track"; events: TrackEventView[] } | { source: "mail"; card: MailCard });

const time = (at: string) => Date.parse(at) || 0;

/** The oldest row loaded from a stream, or nothing when none is. */
const oldest = (rows: { at: string }[]) => (rows.length ? time(rows[rows.length - 1].at) : -Infinity);

/**
 * A person's timeline, newest day first; older days load as you scroll to the end. Each sitting on the
 * site is one card and each mail is one card, placed by the last thing that happened to it. The
 * "Outreach" filter (`kind` = "mail") shows the mails alone. Two streams page separately, so a card is
 * only shown once nothing still to load from the other stream could be newer than it.
 */
const Timeline: FC<{
  userId: string;
  initial: EventPage;
  /** The first page of mail rows, when this view shows them; null when it doesn't or they couldn't be loaded. */
  mail?: MailTimelinePage | null;
  /** The mail rows were asked for and the backend refused. */
  mailFailed?: boolean;
  /** Each mail's subject and what sent it, by send id. */
  sends?: Record<string, { subject: string; from: string | null }>;
  kind?: string;
  feature?: string;
}> = ({ userId, initial, mail = null, mailFailed = false, sends = {}, kind, feature }) => {
  const mailOnly = kind === MAIL_FILTER;
  const [items, setItems] = useState<TrackEventView[]>(mailOnly ? [] : initial.items);
  const [next, setNext] = useState<string | null>(mailOnly ? null : initial.next);
  const [mails, setMails] = useState<MailTimelineRow[]>(mail?.rows ?? []);
  const [mailNext, setMailNext] = useState<MailTimelinePage["next"]>(mail?.next ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();

  const trackMore = next !== null;
  const mailMore = mailNext !== null && mailNext !== undefined;
  // Anything older than this could still have a newer row waiting in the other stream.
  const cutoff = Math.max(trackMore ? oldest(items) : -Infinity, mailMore ? oldest(mails) : -Infinity);

  const older = () =>
    startLoading(async () => {
      try {
        // Page the stream that holds the line back: the one whose oldest loaded row is the newest.
        if (trackMore && (!mailMore || oldest(items) >= oldest(mails))) {
          const page = await getUserEvents(userId, kind === EXTENSION_FILTER ? { before: next, source: EXTENSION_FILTER } : { before: next, kind: mailOnly ? undefined : kind, feature });
          setItems((current) => [...current, ...page.items]);
          setNext(page.next);
        } else if (mailMore) {
          const page = await getUserMailEvents(userId, { page: mailNext });
          setMails((current) => [...current, ...page.rows]);
          setMailNext(page.next ?? null);
        }
        setError(null);
      } catch {
        setError("Couldn't load older activity. Try again.");
      }
    });

  // Older days come on their own near the end of the list; the button is there for when a load fails.
  const end = useRef<HTMLButtonElement>(null);
  const loadOlder = useEffectEvent(older);
  useEffect(() => {
    if (!end.current || loading || error) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && loadOlder(), { rootMargin: "800px" });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [loading, error, next, mailNext]);

  const visits = visitsOf(items.filter((event) => time(event.at) >= cutoff));

  const merged: Item[] = [
    ...visits.map((events): Item => ({ key: events[0].id, at: events[0].at, source: "track", events })),
    ...mailCards(mails)
      .filter((card) => time(card.at) >= cutoff)
      .map((card): Item => ({ key: `mail-${card.key}`, at: card.at, source: "mail", card })),
  ].sort((a, b) => time(b.at) - time(a.at));

  const days: { day: string; at: string; items: Item[] }[] = [];
  for (const item of merged) {
    const day = new Date(item.at).toDateString();
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(item);
    else days.push({ day, at: item.at, items: [item] });
  }

  const failedNote = mailFailed ? <p className="mb-2 text-xs text-[#b23c26]">Their mail rows couldn&apos;t be loaded{mailOnly ? "" : ", so only site activity shows"}.</p> : null;

  if (!merged.length && !trackMore && !mailMore) {
    return (
      <>
        {failedNote}
        {!(mailOnly && mailFailed) ? <p className="text-sm text-gray-500">{mailOnly ? "No mail activity yet." : `Nothing recorded${kind || feature ? " for this filter" : ""} yet.`}</p> : null}
      </>
    );
  }

  return (
    <div>
      {failedNote}
      {days.map(({ day, at, items: cards }) => (
        <section key={day} className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 border-t border-gray-100 py-3 first:border-0 sm:grid-cols-[56px_minmax(0,1fr)]">
          <h3 className="sticky top-2 self-start text-center text-[11px] font-bold uppercase leading-4 text-gray-500">
            {new Date(at).toLocaleDateString("en-GB", { weekday: "short" })}
            <span className="block text-2xl leading-7 tabular-nums text-black">{new Date(at).getDate()}</span>
            {new Date(at).toLocaleDateString("en-GB", { month: "short" })}
            {new Date(at).getFullYear() !== new Date().getFullYear() ? <span className="block font-normal">{new Date(at).getFullYear()}</span> : null}
          </h3>
          <ol className="flex min-w-0 flex-col gap-2">
            {cards.map((item) =>
              item.source === "track" ? (
                <VisitTile key={item.key} events={item.events} />
              ) : (
                <MailTile key={item.key} card={item.card} {...(item.card.sendId ? sends[item.card.sendId] : undefined)} />
              ),
            )}
          </ol>
        </section>
      ))}
      {error ? <p className="text-sm text-[#b23c26]">{error}</p> : null}
      {trackMore || mailMore ? (
        <button ref={end} type="button" onClick={older} disabled={loading} className="mt-2 inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-sm font-bold br-plain-press disabled:opacity-60">
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Show older
        </button>
      ) : (
        <p className="mt-2 text-xs text-gray-500">
          {mailOnly ? "That's every mail event kept (mail events are kept for 400 days)." : "That's everything kept (activity is kept for 180 days)."}
        </p>
      )}
    </div>
  );
};

export default Timeline;
