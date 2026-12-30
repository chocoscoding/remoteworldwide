import type { FC } from "react";
import type { JourneyStep, JourneyStepKind } from "@/app/lib/tracking/journeyTypes";
import { cn } from "@/lib/utils";

// One person's whole way to us and through the site, oldest first (owner, 2026-12-26: "if you open
// a user you see their full journey"): first visit, the sign-in prompt, sign-up, their answers, the
// first time they used each part of the site, when they took up and left the extension, every checkout
// and payment, and the day they were last here once they are gone. The gap between two
// steps shows how long it took.

const DOT: Record<JourneyStepKind, string> = {
  "first-visit": "bg-white",
  prompt: "bg-white",
  "signed-up": "bg-black",
  origin: "bg-white",
  "first-use": "bg-gray-200",
  extension: "bg-[#e2ebf8]",
  "extension-left": "bg-[#fdeae6]",
  checkout: "bg-[#fdeae6]",
  paid: "bg-[#e1f073]",
  left: "bg-[#b23c26]",
};

const when = (at: string) =>
  new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/** "3 days later", or nothing under an hour. */
const gap = (from: string, to: string): string | null => {
  const minutes = (Date.parse(to) - Date.parse(from)) / 60_000;
  if (minutes < 60) return null;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} h later`;
  const days = Math.round(hours / 24);
  return days < 60 ? `${days} ${days === 1 ? "day" : "days"} later` : `${Math.round(days / 30)} months later`;
};

const UserJourneyPath: FC<{ steps: JourneyStep[] }> = ({ steps }) => {
  if (!steps.length) return <p className="text-sm text-gray-500">Nothing recorded on their way yet.</p>;
  return (
    <ol>
      {steps.map((step, i) => {
        const later = i > 0 ? gap(steps[i - 1].at, step.at) : null;
        return (
          <li className="grid grid-cols-[132px_16px_1fr] gap-x-3" key={`${step.kind}-${step.at}-${i}`}>
            <div className="pt-0.5 pb-3">
              <time className="block text-xs tabular-nums text-gray-500" dateTime={step.at}>
                {when(step.at)}
              </time>
              {later ? <span className="block text-[11px] font-semibold text-gray-400">{later}</span> : null}
            </div>
            <span aria-hidden className="relative flex justify-center">
              {steps.length > 1 ? (
                <span className={cn("absolute w-px bg-gray-300", i === 0 ? "top-2 bottom-0" : i === steps.length - 1 ? "top-0 h-2" : "inset-y-0")} />
              ) : null}
              <span className={cn("relative mt-1 size-3 rounded-full border-2 border-black", DOT[step.kind])} />
            </span>
            <div className="min-w-0 pb-3">
              <p className={cn("text-sm", step.kind === "paid" || step.kind === "signed-up" ? "font-bold" : "font-semibold")}>{step.title}</p>
              {step.detail ? <p className="break-words text-xs text-gray-600">{step.detail}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default UserJourneyPath;
