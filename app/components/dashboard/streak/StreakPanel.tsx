"use client";

import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, Gift, Moon, Plus, Share2, Snowflake, Trophy } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import ProgressBar from "@/app/components/dashboard/ui/ProgressBar";
import { addDays, dayKey, dayVisual, fromDayKey, nextUnearnedMilestone, shortDateLabel, tierFor, weekdayIndex } from "@/app/lib/dashboard/streak";
import { hasWeekToShare } from "@/app/lib/dashboard/week-card";
import { streakStatus } from "@/app/lib/dashboard/streak-status";
import { useStreak } from "./StreakContext";
import StreakEmblem from "./StreakEmblem";
import StreakCalendar from "./StreakCalendar";
import StreakRewards from "./StreakRewards";

export interface StreakPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ThisWeek() {
  const { todayKey, byKey, goals, current } = useStreak();
  const today = fromDayKey(todayKey);
  const monday = addDays(today, -weekdayIndex(today));
  const tier = tierFor(current);

  return (
    <ol className="mt-3 flex justify-between">
      {weekdays.map((weekday, i) => {
        const date = addDays(monday, i);
        const key = dayKey(date);
        const restDays = goals.restDaysFrom && key < goals.restDaysFrom ? goals.restDaysBefore ?? goals.restDays : goals.restDays;
        const recorded = byKey.get(key)?.status;
        const status = key >= todayKey && restDays.includes(i) && (!recorded || recorded === "today" || recorded === "future")
          ? "rest" : recorded ?? (key > todayKey ? "future" : key === todayKey ? "today" : null);
        const label = status ? dayVisual(status, tier).label : "No activity";
        const description = `${shortDateLabel(key)} · ${label}`;
        const done = status === "logged" || status === "backfilled";
        return (
          <li key={key} title={description} aria-current={key === todayKey ? "date" : undefined}
            className="flex flex-col items-center gap-2 text-[11px] font-semibold text-black/55 aria-[current=date]:text-primary">
            {weekday}
            <span className="sr-only">{description}</span>
            <span aria-hidden className={cn(
              "grid size-9 place-items-center rounded-full bg-[#f3f4ef] text-[13px] font-bold",
              done && "bg-secondary text-primary",
              status === "backfilled" && "border border-dashed border-primary bg-white",
              status === "freeze" && "bg-blue-50 text-blue-700",
              key === todayKey && "ring-1 ring-primary ring-offset-2",
            )}>
              {done ? <Check className="size-4" /> : status === "rest" ? <Moon className="size-4" />
                : status === "freeze" ? <Snowflake className="size-4" /> : date.getDate()}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

type View = "overview" | "calendar" | "milestones";

export default function StreakPanel({ open, onOpenChange }: StreakPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[min(460px,94vw)] gap-0 overflow-y-auto rounded-2xl border-primary bg-white p-0 text-primary scrollbar-neo sm:rounded-2xl">
        <StreakContent close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// DialogContent unmounts on close, so each visit starts at the overview.
function StreakContent({ close }: { close: () => void }) {
  const [view, setView] = useState<View>("overview");
  const streak = useStreak();
  const { current, longest, freezes, freeFreezes, giftsWaiting, openLog, openGifts, weeks, openWeekCard, repair, openRepair, claimed } = streak;
  const status = streakStatus(streak);
  const next = nextUnearnedMilestone(current, claimed);
  const remaining = next.days - current;
  const shareWeek = hasWeekToShare(weeks?.current) ? "current" : hasWeekToShare(weeks?.previous) ? "previous" : null;

  if (view !== "overview") {
    return (
      <div className="px-6 pb-5">
        <div className="sticky top-0 z-10 flex items-center gap-3 bg-white py-4">
          <button type="button" aria-label="Back to streak" onClick={() => setView("overview")}
            className="grid size-8 place-items-center rounded-lg hover:bg-black/5">
            <ArrowLeft className="size-4" />
          </button>
          <DialogTitle>{view === "calendar" ? "Activity calendar" : "Milestones"}</DialogTitle>
        </div>
        {view === "calendar" ? (
          <>
            <StreakCalendar className="mx-auto" />
            <DialogDescription className="mt-5 border-t border-black/10 pt-4 text-[13px] leading-relaxed text-black/65">
              <strong className="block text-primary">{freezes} backup {freezes === 1 ? "freeze" : "freezes"} · {freeFreezes} free this week</strong>
              A freeze protects your streak for a missed day. It doesn’t add a day.
            </DialogDescription>
            {shareWeek && (
              <button type="button" onClick={() => { close(); openWeekCard(shareWeek); }}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold br-plain-press">
                <Share2 aria-hidden className="size-4" /> Share your week
              </button>
            )}
          </>
        ) : (
          <>
            <DialogDescription className="mb-2 text-[13px] text-black/65">
              You earn each reward once. Select a gift to see what’s included.
            </DialogDescription>
            <StreakRewards />
          </>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-4 bg-[#222e25] py-6 pl-5 pr-12 text-white">
        <StreakEmblem days={current} className="size-20 shrink-0" />
        <div>
          <DialogTitle className="text-[28px] font-bold leading-tight tracking-tight">{current}-day streak</DialogTitle>
          <DialogDescription className="mt-1 text-[13px] leading-5 text-white/80">{status.detail}</DialogDescription>
        </div>
      </div>
      <div className="px-6 py-5">
        {repair && (
          <button type="button" className="mb-5 flex w-full items-center justify-between rounded-lg bg-[#fff1d2] p-3 text-sm font-bold"
            onClick={() => { close(); openRepair(); }}>
            Options for your {repair.brokenStreak}-day streak <ChevronRight aria-hidden className="size-4" />
          </button>
        )}
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">This week</h3>
          <button type="button" onClick={() => setView("calendar")} className="inline-flex items-center gap-1 py-1 text-xs font-semibold hover:underline">
            View calendar <ChevronRight aria-hidden className="size-3.5" />
          </button>
        </div>
        <ThisWeek />
        <div className="mt-5 border-t border-black/10 pt-4">
          <button type="button" className="group flex w-full items-center justify-between gap-2" onClick={() => setView("milestones")}>
            <span className="text-sm font-bold">Next milestone · {next.label}</span>
            <span className="flex items-center gap-1 text-xs font-semibold group-hover:underline">
              View all <ChevronRight aria-hidden className="size-3.5" />
            </span>
          </button>
          <ProgressBar value={(current / next.days) * 100} className="my-3" />
          <span className="flex items-center justify-between text-xs text-black/60">
            <span>{remaining} {remaining === 1 ? "day" : "days"} to go</span>
            {longest > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Trophy aria-hidden className="size-3.5" /> Best · {longest} {longest === 1 ? "day" : "days"}
              </span>
            )}
          </span>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <button type="button" onClick={() => { close(); openLog(); }}
            className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-secondary text-sm font-bold br-shadow-press">
            <Plus aria-hidden className="size-4" /> Log an application
          </button>
          <button type="button" onClick={() => { close(); openGifts(); }}
            className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold br-plain-press">
            <Gift aria-hidden className="size-4" /> Gifts
            {giftsWaiting > 0 && <span className="rounded-full bg-[#f0f1e9] px-2 py-0.5 text-xs">{giftsWaiting}</span>}
          </button>
        </div>
      </div>
    </>
  );
}
