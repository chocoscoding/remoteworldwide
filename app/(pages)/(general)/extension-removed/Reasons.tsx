"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { EXTENSION_URL } from "@/app/lib/extension/url";
import { countEvent } from "@/app/lib/tracking/count";
import { flush, track } from "@/app/lib/tracking/tracker";

// The backend knows these keys and this event's name and path (remoteworldwidebackend
// src/types/extension.ts): it counts the removal without an id, and marks the account when the
// person is signed in here.
const REASONS = [
  ["not-working", "It didn't work"],
  ["wrong-answers", "It filled things in wrong"],
  ["my-sites", "It didn't work on the sites I use"],
  ["stopped-looking", "I'm not looking for a job now"],
  ["privacy", "I was worried about privacy"],
  ["other", "Something else"],
] as const;
type Reason = (typeof REASONS)[number][0];

const EVENT = "Removed the browser extension";
const SENT_KEY = "rww_extension_removed";

/** Once a visit, so a reload is not a second removal. */
function firstLoad(): boolean {
  try {
    if (sessionStorage.getItem(SENT_KEY)) return false;
    sessionStorage.setItem(SENT_KEY, "1");
  } catch {
    /* No storage: count it. */
  }
  return true;
}

const Reasons = () => {
  const [picked, setPicked] = useState<Reason | null>(null);

  useEffect(() => {
    if (!firstLoad()) return;
    countEvent("extension/removed");
    track("custom", EVENT);
    flush();
  }, []);

  const pick = (reason: Reason) => {
    if (picked) return;
    setPicked(reason);
    countEvent(`extension/removed/${reason}`);
    track("custom", EVENT, { reason });
    flush();
  };

  return (
    <>
      <div className="mt-8 grid gap-2.5 sm:grid-cols-2">
        {REASONS.map(([key, label]) => (
          <button
            aria-pressed={picked === key}
            className={cn(
              "flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              picked === key ? "border-primary bg-secondary" : "border-primary/20 bg-white enabled:hover:border-primary",
              picked && picked !== key && "opacity-50",
            )}
            disabled={picked !== null && picked !== key}
            key={key}
            onClick={() => pick(key)}
            type="button">
            {label}
            {picked === key ? <Check aria-hidden className="h-4 w-4 flex-none" /> : null}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-5 min-h-6 text-sm font-semibold">
        {picked ? "Thank you. That tells us what to fix." : ""}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-primary/10 pt-6">
        <Link className="inline-flex h-12 items-center rounded-xl bg-primary px-6 text-sm font-bold text-white br-plain-press br-lime" href="/dashboard">
          Go to dashboard
        </Link>
        <a className="inline-flex h-12 items-center rounded-xl border border-primary/20 bg-white px-6 text-sm font-bold hover:border-primary" href={EXTENSION_URL} rel="noopener noreferrer" target="_blank">
          Add the extension again
        </a>
      </div>
    </>
  );
};

export default Reasons;
