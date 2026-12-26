"use client";

import { useEffect, type FC, type ReactNode } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { signupWithNext } from "@/app/lib/next-url";
import { promptSeen } from "@/app/lib/tracking/journey";
import { FREE_PREP_START, freePrepStart } from "@/app/lib/tracking/freePrepFunnel";
import styles from "./freePrep.module.css";

/** The sign-in prompt these buttons are, for the admin's journey screen (tracking/journey.ts). */
const PROMPT = "interview-prep" as const;

/**
 * Bold, in the theme lime (owner, 2026-12-26: "use our theme color", "some border radius"): the
 * ink hairline and hard shadow, slightly rounded, pressed in on click. `dark` swaps the shadow to
 * white so it still reads on a dark panel.
 */
const LOOKS = {
  light: "",
  dark: "br-white",
} as const;

/**
 * Every "Start your free interview" on /free-interview-prep. Signed out it leads to sign-up (marked
 * as the interview-prep prompt, so the sign-up page counts it opened) and on to the prep screen with
 * the add-a-role dialog open; signed in it goes straight there. Until the session is known it renders
 * the signed-out link, so the static page never flashes a button it takes back. `placement` names
 * the button in the page's funnel counts (tracking/freePrepFunnel.ts).
 */
const FreePrepCta: FC<{
  placement: string;
  look?: keyof typeof LOOKS;
  /** Lime rings breathing out of the button (owner: "a button that pulsates"). */
  pulse?: boolean;
  className?: string;
  tabIndex?: number;
  children?: ReactNode;
}> = ({
  placement,
  look = "light",
  pulse = false,
  className,
  tabIndex,
  children = "Start your free interview",
}) => {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  useEffect(() => {
    if (status === "unauthenticated") promptSeen(PROMPT);
  }, [status]);
  return (
    <Link
      href={signedIn ? FREE_PREP_START : signupWithNext(FREE_PREP_START, PROMPT)}
      onClick={() => freePrepStart(placement)}
      tabIndex={tabIndex}
      data-track={`free-interview-prep-${placement}`}
      className={cn(
        "group inline-flex h-14 items-center justify-center gap-3 whitespace-nowrap rounded-xl bg-secondary px-6 sm:px-7 hover:bg-secondary2 text-[15px] font-black uppercase tracking-[0.06em] text-primary",
        "br-bold-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        LOOKS[look],
        pulse && styles.pulse,
        className,
      )}>
      {children}
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={2.75} aria-hidden />
    </Link>
  );
};

export default FreePrepCta;
