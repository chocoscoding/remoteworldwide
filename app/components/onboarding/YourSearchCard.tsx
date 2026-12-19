"use client";

// "Your search" (2026-12-09): six quick answers about the search as it is right now, saved to
// preferences (situation, monthsSearching, applicationsLastMonth, repliesLastMonth, targetCountry,
// and the first target role). A step on /dashboard/onboarding, and (2026-12-19) a pop-up over the
// dashboard home until the situation is answered or it is closed (`YourSearchNudge`), no longer a
// card in the page. Every answer is optional.

import { useEffect, useState, useSyncExternalStore, type FC } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProfileSettings } from "@/hooks/queries/useSettingsQuery";
import { useSaveSettingsSection } from "@/hooks/mutations/useSettingsMutations";
import { SEARCH_SITUATIONS, type JobPreferences, type SearchSituation } from "@/app/lib/settings/types";
import { BUTTON_PRIMARY, EYEBROW, STEP_CARD } from "./ui";

const SITUATION_LABELS: Record<SearchSituation, string> = {
  employed: "Employed",
  unemployed: "Not working",
  student: "Student",
};

const INPUT =
  "h-10 w-full rounded-lg border border-primary/20 bg-white px-3 text-sm text-primary outline-none transition-colors placeholder:text-primary/35 hover:border-primary/50 focus:border-primary";

const LABEL = "text-xs font-semibold text-primary/70";

type Form = { role: string; situation: SearchSituation | ""; months: string; applications: string; replies: string; country: string };

const text = (value: number | null | undefined) => (typeof value === "number" ? String(value) : "");

const formOf = (preferences: JobPreferences | undefined): Form => ({
  role: preferences?.targetRoles?.[0] ?? "",
  situation: preferences?.situation ?? "",
  months: text(preferences?.monthsSearching),
  applications: text(preferences?.applicationsLastMonth),
  replies: text(preferences?.repliesLastMonth),
  country: preferences?.targetCountry ?? "",
});

/** A whole number from 0 to `max`, or null for an empty or unreadable box. */
const count = (value: string, max: number): number | null => {
  if (!value.trim()) return null;
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : null;
};

const YourSearchCard: FC<{ variant?: "step" | "card"; onDismiss?: () => void; onSaved?: () => void; className?: string }> = ({
  variant = "step",
  onDismiss,
  onSaved,
  className,
}) => {
  const settings = useProfileSettings();
  const save = useSaveSettingsSection("preferences");
  const preferences = settings.data?.preferences;
  const [form, setForm] = useState<Form>(() => formOf(preferences));
  const [loaded, setLoaded] = useState(Boolean(preferences));

  // The settings arrive after the first paint on a cold cache: fill the form once, then leave it to the user.
  useEffect(() => {
    if (loaded || !preferences) return;
    setForm(formOf(preferences));
    setLoaded(true);
  }, [loaded, preferences]);

  const edit = (patch: Partial<Form>) => setForm((old) => ({ ...old, ...patch }));

  const onSave = () => {
    const roles = preferences?.targetRoles ?? [];
    const role = form.role.trim();
    const targetRoles = role ? [role, ...roles.slice(1).filter((r) => r.toLowerCase() !== role.toLowerCase())] : roles.slice(1);
    save.mutate(
      {
        targetRoles,
        situation: form.situation,
        monthsSearching: count(form.months, 60),
        applicationsLastMonth: count(form.applications, 1000),
        repliesLastMonth: count(form.replies, 1000),
        targetCountry: form.country.trim().slice(0, 80),
      },
      { onSuccess: () => onSaved?.() },
    );
  };

  const id = (field: string) => `your-search-${variant}-${field}`;

  return (
    <section className={cn(STEP_CARD, "p-5 md:p-6", className)} aria-labelledby={id("heading")}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={EYEBROW}>Your search</p>
          <h2 id={id("heading")} className="mt-1.5 text-lg font-bold text-primary">
            Where is your search at?
          </h2>
          <p className="mt-1 text-sm text-primary/60">So the jobs and emails you get fit where you are. All optional.</p>
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Hide this card"
            className="inline-flex h-7 w-7 flex-none cursor-pointer items-center justify-center rounded-md border border-primary/15 bg-white text-primary transition-colors hover:border-primary">
            <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 sm:col-span-2" htmlFor={id("role")}>
          <span className={LABEL}>Role you&apos;re after</span>
          <input
            id={id("role")}
            className={INPUT}
            value={form.role}
            maxLength={120}
            placeholder="e.g. Product designer"
            onChange={(e) => edit({ role: e.target.value })}
          />
        </label>

        <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
          <legend className={cn(LABEL, "mb-1.5")}>Right now you are</legend>
          <div className="flex flex-wrap gap-2">
            {SEARCH_SITUATIONS.map((situation) => {
              const on = form.situation === situation;
              return (
                <button
                  key={situation}
                  type="button"
                  aria-pressed={on}
                  onClick={() => edit({ situation: on ? "" : situation })}
                  className={cn(
                    "h-9 cursor-pointer rounded-full border px-3.5 text-sm font-semibold transition-colors",
                    on ? "border-primary bg-secondary text-primary" : "border-primary/20 bg-white text-primary/75 hover:border-primary/60",
                  )}>
                  {SITUATION_LABELS[situation]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5" htmlFor={id("months")}>
          <span className={LABEL}>Months searching</span>
          <input id={id("months")} className={INPUT} type="number" inputMode="numeric" min={0} max={60} value={form.months} placeholder="0" onChange={(e) => edit({ months: e.target.value })} />
        </label>

        <label className="flex flex-col gap-1.5" htmlFor={id("country")}>
          <span className={LABEL}>Country you want to work from</span>
          <input id={id("country")} className={INPUT} value={form.country} maxLength={80} placeholder="Anywhere" onChange={(e) => edit({ country: e.target.value })} />
        </label>

        <label className="flex flex-col gap-1.5" htmlFor={id("applications")}>
          <span className={LABEL}>Applications sent last month</span>
          <input
            id={id("applications")}
            className={INPUT}
            type="number"
            inputMode="numeric"
            min={0}
            max={1000}
            value={form.applications}
            placeholder="0"
            onChange={(e) => edit({ applications: e.target.value })}
          />
        </label>

        <label className="flex flex-col gap-1.5" htmlFor={id("replies")}>
          <span className={LABEL}>Replies last month</span>
          <input
            id={id("replies")}
            className={INPUT}
            type="number"
            inputMode="numeric"
            min={0}
            max={1000}
            value={form.replies}
            placeholder="0"
            onChange={(e) => edit({ replies: e.target.value })}
          />
        </label>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button type="button" className={BUTTON_PRIMARY} disabled={save.isPending || !settings.data} onClick={onSave}>
          {save.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Save answers
        </button>
      </div>
    </section>
  );
};

export default YourSearchCard;

// The dashboard home's pop-up: shown until the situation is answered or it is closed.

const DISMISS_KEY = "rww:your-search-dismissed";
const DISMISS_EVENT = "rww:your-search-dismissed";

const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};
const subscribeDismissed = (onChange: () => void) => {
  window.addEventListener(DISMISS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DISMISS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};
/** On the server, and before hydration, it counts as dismissed, so the card never flashes in and out. */
const dismissedOnServer = () => true;

/** How long the home shows before the pop-up opens, so it never lands on top of the first paint. */
const OPEN_DELAY_MS = 900;

export const YourSearchNudge: FC = () => {
  const settings = useProfileSettings();
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, dismissedOnServer);
  const [savedHere, setSavedHere] = useState(false);
  const [ready, setReady] = useState(false);
  const preferences = settings.data?.preferences;

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  if (dismissed || !preferences || savedHere) return null;
  if (preferences.situation) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* No storage: it hides for this visit only. */
    }
    window.dispatchEvent(new Event(DISMISS_EVENT));
    setSavedHere(true);
  };

  // Closing it (the X, Escape or a click outside) hides it for good, as the card's X did.
  return (
    <Dialog open={ready} onOpenChange={(open) => (open ? undefined : dismiss())}>
      <DialogContent
        className="max-h-[90dvh] max-w-xl gap-0 overflow-y-auto border-0 bg-transparent p-0 shadow-none"
        // Focus the pop-up itself, not the role field: Radix would select the saved role's text.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}>
        <DialogTitle className="sr-only">Where is your search at?</DialogTitle>
        <DialogDescription className="sr-only">A few optional answers about your search.</DialogDescription>
        <YourSearchCard variant="card" onSaved={() => setSavedHere(true)} />
      </DialogContent>
    </Dialog>
  );
};
