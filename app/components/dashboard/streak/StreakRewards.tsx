"use client";

import { Check, ChevronDown, Gift, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { milestonesUpTo, nextUnearnedMilestone } from "@/app/lib/dashboard/streak";
import { GIFT_CATALOGUE, GIFT_POOLS } from "@/app/lib/dashboard/gifts";
import { milestoneGiftRef } from "@/app/lib/streak/types";
import { useStreak } from "./StreakContext";

export default function StreakRewards() {
  const { current, claimed, gifts } = useStreak();
  const upcoming = nextUnearnedMilestone(current, claimed);
  const milestones = milestonesUpTo(Math.max(current, ...claimed));

  return (
    <ul className="divide-y divide-black/10">
      {milestones.map((milestone) => {
        const { days, label, giftTier, perk } = milestone;
        const earned = claimed.includes(days) || current >= days;
        const next = days === upcoming.days;
        const drawn = gifts.find((gift) => gift.refId === milestoneGiftRef(days));
        const reward = drawn ? GIFT_CATALOGUE[drawn.kind].label : giftTier === "big" ? "Premium surprise gift" : "Surprise gift";
        const Icon = earned ? Check : next ? Gift : Lock;
        const row = (
          <>
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full",
              earned ? "bg-[#eaf3d7] text-[#45632d]" : next ? "bg-secondary" : "bg-[#f2f3ee] text-black/50")}>
              <Icon aria-hidden className="size-4" />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold">{label}</span>
              <span className="text-xs text-black/60">Day {days}{(drawn || giftTier) && <> · {reward}</>}</span>
            </span>
            <span className={cn("text-xs font-semibold", next ? "rounded-md bg-secondary px-2 py-1" : "text-black/55")}>
              {earned ? "Earned" : next ? "Next" : "Locked"}
            </span>
          </>
        );

        return (
          <li key={days}>
            {giftTier || perk ? (
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  {row}
                  <ChevronDown aria-hidden className="size-4 text-black/50 transition-transform group-open:rotate-180" />
                </summary>
                <div className="pb-4 pl-11 text-xs leading-relaxed text-black/65">
                  {giftTier && <p>One of {GIFT_POOLS[giftTier].map((kind) => GIFT_CATALOGUE[kind].label).join(", ")}.</p>}
                  {perk && <p>{perk}</p>}
                </div>
              </details>
            ) : (
              <div className="flex items-center gap-3 py-3 pr-7">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
