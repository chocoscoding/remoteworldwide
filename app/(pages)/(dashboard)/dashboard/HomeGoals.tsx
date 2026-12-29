"use client";

import { useEffect, useRef } from "react";
import { Minus, Pencil, Plus, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import Pill from "@/app/components/dashboard/ui/Pill";
import { useActivity } from "@/app/components/dashboard/activity/ActivityProvider";
import { ACTION_KINDS, type ActionKind } from "@/app/lib/dashboard/activity";
import { clampTarget, dailyMath, TARGET_STEP, HIGH_VOLUME_THRESHOLD, TARGET_MAX, TARGET_MIN } from "@/app/lib/dashboard/goals";

const WEEK_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function HomeGoals() {
  const { goals, setWeeklyTarget, nudgeWeeklyTarget, toggleRestDay, habits, addHabit, updateHabit, removeHabit } = useActivity();
  const { weeklyTarget } = goals;
  const restDays = new Set(goals.restDays);
  const math = dailyMath(weeklyTarget, restDays);
  const highVolume = weeklyTarget > HIGH_VOLUME_THRESHOLD;

  // Press-and-hold on the stepper repeats. Held in a ref rather than state so
  // the interval never re-renders anything, and cleared on unmount so a held
  // button can't outlive the screen.
  const holdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopHold = () => {
    if (holdRef.current) clearInterval(holdRef.current);
    holdRef.current = null;
  };
  const startHold = (delta: number) => {
    nudgeWeeklyTarget(delta);
    stopHold();
    holdRef.current = setInterval(() => nudgeWeeklyTarget(delta), 110);
  };
  useEffect(() => stopHold, []);

  return (
    <Dialog onOpenChange={(open) => { if (!open) stopHold(); }}>
      <DialogTrigger className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white">
        <Pencil aria-hidden className="size-3" /> Edit goals
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-[min(92vw,920px)] overflow-y-auto bg-white p-7 text-primary">
        <div>
          <DialogTitle>Goals and habits</DialogTitle>
          <DialogDescription className="mt-2">Changes save automatically.</DialogDescription>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[.85fr_1.15fr] gap-7">
          <div className="flex flex-col gap-7">
            {/* Weekly target stepper */}
            <div>
              <p className="text-sm font-bold text-primary mb-2.5">Applications per week</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease weekly target"
                  onPointerDown={() => startHold(-TARGET_STEP)}
                  onPointerUp={stopHold}
                  onPointerLeave={stopHold}
                  onPointerCancel={stopHold}
                  // Pointer clicks are already handled by onPointerDown;
                  // detail === 0 means the button was activated by keyboard.
                  onClick={(e) => e.detail === 0 && nudgeWeeklyTarget(-TARGET_STEP)}
                  disabled={weeklyTarget <= TARGET_MIN}
                  className={
                    "h-9 w-9 flex-none rounded-full bg-white flex items-center justify-center br-shadow-press cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:shadow-none"
                  }>
                  <Minus className="h-4 w-4" />
                </button>
                {/* Typed entry as well as stepping — nobody is pressing "+" 380 times. */}
                <input
                  type="number"
                  aria-label="Weekly target"
                  value={weeklyTarget}
                  min={TARGET_MIN}
                  max={TARGET_MAX}
                  onChange={(e) => setWeeklyTarget(clampTarget(Number(e.target.value)))}
                  className="w-[72px] rounded-sm border border-black/15 px-2 py-1 text-center text-3xl font-bold text-primary tabular-nums outline-none transition-colors focus:border-[#222325] focus:shadow-[2px_2px_0_0_#e1f073] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label="Increase weekly target"
                  onPointerDown={() => startHold(TARGET_STEP)}
                  onPointerUp={stopHold}
                  onPointerLeave={stopHold}
                  onPointerCancel={stopHold}
                  onClick={(e) => e.detail === 0 && nudgeWeeklyTarget(TARGET_STEP)}
                  disabled={weeklyTarget >= TARGET_MAX}
                  className={
                    "h-9 w-9 flex-none rounded-full bg-white flex items-center justify-center br-shadow-press cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:shadow-none"
                  }>
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs text-black/60">{math.sentence}</p>
            </div>

            {/* Rest-day picker */}
            <div>
              <p className="text-sm font-bold text-primary mb-1">Working days</p>
              <p className="text-xs text-black/60 mb-2.5">
                Select the days you work on your search. Changes start tomorrow.
              </p>
              <div className="flex gap-1.5">
                {WEEK_DAY_LABELS.map((day, i) => {
                  // Filled means active. The picker used to fill the *rest*
                  // days, which read backwards — a solid chip says "on".
                  const working = !restDays.has(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={working}
                      aria-label={day}
                      onClick={() => toggleRestDay(i)}
                      className={cn(
                        // Squarer than the old rounded-md, and it presses on
                        // click — but with no shadow to press into, so it
                        // reads as a toggle rather than a raised control.
                        "h-9 flex-1 max-w-12 rounded-md text-xs font-bold flex items-center justify-center cursor-pointer",
                        "transition-[transform,background-color] duration-100 ease-out active:translate-x-[1px] active:translate-y-[1px]",
                        working ? "bg-primary text-white" : "bg-[#f0f0ea] text-black/60 hover:bg-[#e7e7df]",
                      )}>
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary goals */}
            <div>
              <p className="text-sm font-bold text-primary mb-2.5">
                {highVolume ? "Quality signal" : "Secondary goals"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Pill variant="positive">Reply rate</Pill>
                {/* At high volume nobody is individually crafting each application,
                    so the UI reports tailoring rate + median ATS instead of implying
                    they are. Avg ATS is never a *target* — it's an outcome, it's
                    gameable, and it dips for reasons the user didn't cause. */}
                {highVolume && <Pill variant="positive">Tailoring rate</Pill>}
                {highVolume && <Pill variant="positive">Median ATS</Pill>}
              </div>
              <p className="mt-2 text-xs text-black/60">
                {highVolume
                  ? "At this volume we also track how many applications you tailor."
                  : "You can see your reply rate in Search stats."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-5">
            <div className="rounded-xl bg-[#f7f8f2] p-4">
              <div className="flex items-baseline justify-between gap-3 mb-1">
                <p className="text-sm font-bold text-primary">Daily habits</p>
                <span className="text-[11px] font-semibold text-black/60">{habits.length} habits</span>
              </div>
              <p className="text-xs text-black/60 mb-2.5">Habits are checked off automatically as you work.</p>
              {/* A plain list that becomes editable on contact. Boxing every
                  field made five habits look like a form to fill in; at rest
                  this reads as the list it is. */}
              <div className="flex flex-col gap-0.5 -mx-1">
                {habits.map((h) => (
                  <div key={h.id} className="group flex items-center gap-2 rounded-sm px-1 py-1 transition-colors hover:bg-[#fbfbf7]">
                    <input
                      aria-label="Habit name"
                      value={h.label}
                      onChange={(e) => updateHabit(h.id, { label: e.target.value })}
                      className="min-w-0 flex-1 rounded bg-transparent px-1.5 py-1 text-sm text-primary outline-none transition-colors hover:bg-[#f3f3ef] focus:bg-white focus:ring-1 focus:ring-black/25"
                    />
                    <select
                      aria-label={`What completes ${h.label}`}
                      title="Counts when this exists"
                      value={h.kind}
                      onChange={(e) => updateHabit(h.id, { kind: e.target.value as ActionKind })}
                      // A lime chip rather than a bare select: it carries the
                      // brand colour, and dropping the native caret takes the
                      // last piece of chrome out of the row.
                      className="flex-none appearance-none rounded-full bg-[#eaf2b8] px-2.5 py-1 text-[11px] font-semibold text-[#222325] outline-none transition-colors hover:bg-secondary focus:ring-1 focus:ring-black/25 cursor-pointer">
                      {(Object.keys(ACTION_KINDS) as ActionKind[]).map((k) => (
                        <option key={k} value={k}>
                          {ACTION_KINDS[k].short}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={`Remove ${h.label}`}
                      onClick={() => removeHabit(h.id)}
                      className="h-5 w-5 flex-none rounded text-black/55 flex items-center justify-center transition-colors hover:text-black/70 cursor-pointer">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addHabit}
                  className="mt-1 flex items-center gap-1.5 rounded-sm border border-dashed border-black/20 px-2.5 py-1.5 text-xs font-semibold text-black/60 hover:border-black/40 hover:text-primary transition-colors cursor-pointer">
                  <Plus className="h-3 w-3 flex-none" />
                  Add your own habit
                </button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
