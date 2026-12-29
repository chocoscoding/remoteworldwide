"use client";

// The streak chip that lives in a screen header. Shows the live flame + day
// count, escalates its colour with the tier, and opens the full streak panel
// on click.
//
// Micro-interactions: the chip presses down into its own offset shadow on
// hover — it slides by exactly the shadow's offset while the shadow collapses
// to nothing, so it reads as being pushed into the surface rather than
// sliding across it. The count rolls when it changes.

import { useState, type FC } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { tierFor } from "@/app/lib/dashboard/streak";
import { streakStatus } from "@/app/lib/dashboard/streak-status";
import { useStreak } from "./StreakContext";
import StreakEmblem from "./StreakEmblem";
import StreakPanel from "./StreakPanel";

export interface StreakPillProps {
  className?: string;
}

const StreakPill: FC<StreakPillProps> = ({ className }) => {
  const streak = useStreak();
  const { current, repair, streakLoading } = streak;
  const status = streakStatus(streak);
  const label = repair ? "Recovery available" : status.label;
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const tier = tierFor(current);

  if (streakLoading) return null;

  return (
    <>
      {/* A plain button, not a `motion.button`: the press is the tier's CSS
          classes moving the chip onto its own shadow while the shadow
          collapses, and motion's inline `transform` would fight those. The
          count roll below keeps its own AnimatePresence regardless. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${current}-day streak. ${label}. Open streak details`}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg pl-1.5 pr-3 py-1 text-[13px] font-bold whitespace-nowrap cursor-pointer",
          current ? tier.chip : "bg-white text-primary",
          current ? (reduceMotion ? tier.shadow : tier.press) : (reduceMotion ? "br-shadow" : "br-shadow-press"),
          className,
        )}>
        <StreakEmblem days={current} className="mr-0.5 size-7" />

        {/* The count rolls up when the streak grows */}
        <span className="relative inline-flex h-4 items-center overflow-hidden tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={current}
              initial={reduceMotion ? undefined : { y: 12, opacity: 0 }}
              animate={reduceMotion ? undefined : { y: 0, opacity: 1 }}
              exit={reduceMotion ? undefined : { y: -12, opacity: 0 }}
              transition={{ type: "spring", stiffness: 480, damping: 32 }}
              className="inline-block">
              {current}
            </motion.span>
          </AnimatePresence>
        </span>
        <span>day streak</span>

        {label !== "Secured today" && <span className="hidden lg:inline border-l border-current/25 pl-2 ml-1 text-[11px] font-medium">{label}</span>}
      </button>

      <StreakPanel open={open} onOpenChange={setOpen} />
    </>
  );
};

export default StreakPill;
