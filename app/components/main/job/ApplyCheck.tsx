"use client";

// Asks "Did you apply?" when someone is back from a job's application page. The rules on when are in
// app/lib/jobs/applyCheck.ts; this looks when the tab is seen again and on each page, and loads the
// card and its calls only when there is something to ask. It never covers the page or takes focus.

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { APPLY_CHECK_EVENT, dueApplyCheck, markAsked, mayAskOn, settleApplyCheck, type ApplyCheckEntry } from "@/app/lib/jobs/applyCheck";
import { track } from "@/app/lib/tracking/tracker";

const ApplyCheckCard = dynamic(() => import("./ApplyCheckCard"), { ssr: false });

/** A moment for the page to settle first, and how often it looks again while they are busy. */
const SETTLE_MS = 1200;
const LOOK_AGAIN_MS = 2000;

const isBusy = () =>
  Boolean(document.querySelector("dialog[open], [role='dialog'][data-state='open']")) || Boolean(document.activeElement?.matches("input, textarea, select, [contenteditable='true']"));

export default function ApplyCheck() {
  const pathname = usePathname() ?? "/";
  const { data: session, status } = useSession();
  const user = session?.user;
  // An unverified or leaving account can't add to the tracker, so there is no answer to act on.
  const userId = status === "authenticated" && user?.verified !== false && !user?.deletionDueAt ? (user?.id ?? null) : null;
  const allowed = mayAskOn(pathname);
  const [entry, setEntry] = useState<ApplyCheckEntry | null>(null);

  useEffect(() => {
    if (!userId || !allowed || entry) return;
    let timer = 0;
    let stopped = false;
    let checking = false;

    const look = async () => {
      if (stopped || checking || document.visibilityState !== "visible") return;
      const due = dueApplyCheck(userId);
      if (!due) return;
      if (isBusy()) {
        timer = window.setTimeout(look, LOOK_AGAIN_MS);
        return;
      }
      checking = true;
      // If the tracker can't be read, ask anyway: "Yes" checks again before it adds anything.
      const known = await import("@/app/lib/jobs/applyCheckActions").then((m) => m.alreadyTracked(due)).catch(() => false);
      checking = false;
      if (stopped) return;
      if (known) {
        settleApplyCheck(due.jobId);
        void look();
        return;
      }
      // Another tab may have asked while this one was checking.
      if (dueApplyCheck(userId)?.jobId !== due.jobId) return;
      markAsked(due.jobId);
      track("custom", APPLY_CHECK_EVENT, { answer: "asked", job: due.title, away: Math.round((Date.now() - due.at) / 60_000) });
      setEntry(due);
    };
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(look, SETTLE_MS);
    };

    soon();
    document.addEventListener("visibilitychange", soon);
    // The application opened in another window: this one was never hidden.
    window.addEventListener("focus", soon);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", soon);
      window.removeEventListener("focus", soon);
    };
  }, [userId, allowed, pathname, entry]);

  if (!entry || !userId || !allowed) return null;
  return <ApplyCheckCard key={`${entry.jobId}:${entry.at}`} entry={entry} user={userId} onDone={() => setEntry(null)} />;
}
