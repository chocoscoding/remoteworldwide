"use client";

// "Jobs like this by email" for signed-out visitors on a public job page: a full-width strip
// under the page's buttons, and the same form once as a slide-in on the second job of a visit. The slide-in never covers the page,
// takes focus or opens over a dialog, and stays away for 30 days once closed. The list and its mails:
// the backend's services/mail/jobAlertService.ts.

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useSession } from "next-auth/react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { countEvent } from "@/app/lib/tracking/count";
import {
  dismissJobAlerts,
  joinJobAlerts,
  looksLikeEmail,
  markSlideInShown,
  onJobAlertsChange,
  readJobAlerts,
  savedEmail,
  slideInDue,
} from "@/app/lib/jobs/jobAlerts";

export type AlertJob = { id: string; slug: string; category?: string | null };

/** How long they get with the job before the slide-in, and how often it looks again while they are busy. */
const SLIDE_IN_AFTER_MS = 6000;
const LOOK_AGAIN_MS = 2000;
const BOX_ID = "job-alerts";

const heading = (job: AlertJob) => (job.category ? `Get ${job.category} jobs by email` : "Get jobs like this by email");

/** Reading a dialog, typing, or already looking at the box: not now. */
function isBusy(): boolean {
  if (document.querySelector("dialog[open], [role='dialog'][data-state='open']")) return true;
  if (document.activeElement?.matches("input, textarea, select")) return true;
  const box = document.getElementById(BOX_ID)?.getBoundingClientRect();
  return Boolean(box && box.top < window.innerHeight && box.bottom > 0);
}

function AlertForm({ job, place, onJoined }: { job: AlertJob; place: "box" | "slide-in"; onJoined: () => void }) {
  const id = useId();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    if (!looksLikeEmail(email)) {
      setError("That email doesn't look right.");
      return;
    }
    setSending(true);
    setError(null);
    const problem = await joinJobAlerts({ email, jobSlug: job.slug, website: String(form.get("website") ?? "") });
    setSending(false);
    if (problem) {
      setError(problem);
      return;
    }
    countEvent(`job-alerts/joined-${place}`);
    onJoined();
  };

  return (
    <form onSubmit={submit} noValidate className={place === "box" ? "w-full sm:w-auto sm:min-w-0 sm:max-w-[520px] sm:flex-1" : "mt-4"}>
      <div className={cn("flex flex-col gap-2", place === "box" && "sm:flex-row")}>
        <label className="sr-only" htmlFor={id}>
          Email address
        </label>
        <input
          id={id}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={savedEmail()}
          placeholder="you@email.com"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 w-full min-w-0 rounded-lg border border-[#222325] bg-white px-3.5 text-base text-[#222325] outline-none placeholder:text-black/40 focus:ring-2 focus:ring-[#222325]/30 sm:text-sm"
        />
        {/* Only a script fills this in. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />
        <button
          type="submit"
          disabled={sending}
          className="h-11 flex-none cursor-pointer rounded-lg bg-[#222325] px-5 text-sm font-bold text-white br-shadow-press br-lime disabled:cursor-default disabled:opacity-70">
          {sending ? "Adding you…" : "Email me jobs"}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-xs font-semibold text-[#b23c26]">
          {error}
        </p>
      ) : null}
    </form>
  );
}

const Joined = () => (
  <p role="status" className="flex items-center gap-2.5 text-sm font-bold text-[#222325]">
    <span className="grid h-6 w-6 flex-none place-content-center rounded-full border border-[#222325] bg-[#e1f073]">
      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
    </span>
    You&apos;re on the list. The first jobs are on their way.
  </p>
);

const useRemembered = () => useSyncExternalStore(onJobAlertsChange, readJobAlerts, () => null);

/** The strip as wide as the job and its sidebar (JobPage.module.css .layout). Signed out only, and gone for someone already on the list, except to say so on the page they joined on. */
export function JobAlertBox({ job }: { job: AlertJob }) {
  const remembered = useRemembered();
  const [joinedHere, setJoinedHere] = useState(false);
  const { status } = useSession();
  if (status !== "unauthenticated" || (remembered === "joined" && !joinedHere)) return null;
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 md:px-6 min-[1101px]:px-8">
      <section
        id={BOX_ID}
        aria-label="Jobs by email"
        className="relative flex flex-col gap-4 rounded-2xl bg-white p-5 text-[#222325] br-bold br-lime sm:min-h-24 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-8">
        {joinedHere ? (
          <Joined />
        ) : (
          <>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold leading-tight">{heading(job)}</h2>
              <p className="mt-1 text-sm text-black/65">Once a week. Unsubscribe any time.</p>
            </div>
            <AlertForm job={job} place="box" onJoined={() => setJoinedHere(true)} />
          </>
        )}
      </section>
    </div>
  );
}

/** The same form, once, on the second job someone opens in a visit. */
export function JobAlertSlideIn({ job }: { job: AlertJob }) {
  const [open, setOpen] = useState(false);
  const [joined, setJoined] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!slideInDue(job.id)) return;
    let timer = window.setTimeout(function look() {
      if (isBusy()) {
        timer = window.setTimeout(look, LOOK_AGAIN_MS);
        return;
      }
      // Joined or closed in the box or another tab since.
      if (readJobAlerts() === "joined") return;
      markSlideInShown();
      countEvent("job-alerts/shown");
      setOpen(true);
    }, SLIDE_IN_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [job.id]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // One form at a time: it steps aside once the strip is on screen, unless they are using it.
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const strip = open ? document.getElementById(BOX_ID) : null;
    if (!strip) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !panel.current?.contains(document.activeElement)) setOpen(false);
    });
    watch.observe(strip);
    return () => watch.disconnect();
  }, [open]);

  if (!open) return null;

  const close = () => {
    if (!joined) {
      dismissJobAlerts();
      countEvent("job-alerts/dismissed");
    }
    setOpen(false);
  };

  return (
    <aside
      ref={panel}
      aria-label="Jobs by email"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
      // Above the mobile Apply bar, which is stuck to the bottom of the screen.
      className="fixed inset-x-4 bottom-[calc(96px+env(safe-area-inset-bottom))] z-30 rounded-2xl bg-white p-5 text-[#222325] br-bold motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in-0 motion-safe:duration-300 md:inset-x-auto md:bottom-6 md:right-6 md:w-[360px]">
      <button
        type="button"
        onClick={close}
        className="absolute right-3 top-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-white text-[#222325] hover:bg-black/5">
        <X className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        <span className="sr-only">Close</span>
      </button>
      {joined ? (
        <div className="pr-8">
          <Joined />
        </div>
      ) : (
        <>
          <h2 className="pr-8 text-lg font-extrabold leading-tight">{heading(job)}</h2>
          <p className="mt-1 text-sm text-black/65">New remote roles, once a week. Unsubscribe any time.</p>
          <AlertForm
            job={job}
            place="slide-in"
            onJoined={() => {
              setJoined(true);
              closeTimer.current = window.setTimeout(() => setOpen(false), 5000);
            }}
          />
        </>
      )}
    </aside>
  );
}
