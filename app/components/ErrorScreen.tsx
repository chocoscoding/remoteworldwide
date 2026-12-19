"use client";

import type { FC, ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowLeft, Home, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const ALERT_SIZE = "h-[7.5rem] w-[7.5rem] sm:h-[11rem] sm:w-[11rem] md:h-[14rem] md:w-[14rem]";

// This screen is bundled with every route (the root error and not-found boundaries use it), so a
// plain import put lottie-react, the biggest script on the site, on every page. Loaded here only
// once an error screen renders; until then a box the animation's size holds its place.
const Lottie = dynamic(() => import("lottie-react").then((mod) => mod.Lottie), {
  ssr: false,
  loading: () => <span className={cn("block", ALERT_SIZE)} />,
});

export interface ErrorScreenProps {
  digits: [string, string];
  title: string;
  message?: string;
  /** Replaces the buttons entirely. */
  action?: ReactNode;
  /** An error boundary's retry: the first button becomes "Try again" instead of "Go back". */
  onRetry?: () => void;
  /** Shown small under the buttons, for matching a report to the server logs (an error's digest). */
  reference?: string;
  fit?: "screen" | "shell";
}

export const ERROR_BUTTON =
  "inline-flex h-12 items-center gap-2 rounded-sm border-2 border-primary px-5 text-sm font-bold transition-all drop-shadow-primary2-hover";

const SHELLS = ["/heroshima", "/dashboard"];

const ErrorScreen: FC<ErrorScreenProps> = ({ digits: [left, right], title, message, action, onRetry, reference, fit }) => {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const shell = SHELLS.find((s) => pathname.startsWith(s));
  const home = shell ?? "/";
  const inShell = (fit ?? (shell ? "shell" : "screen")) === "shell";

  return (
    <section
      className={cn(
        "flex w-full flex-col items-center justify-center bg-primary2 px-4 py-16 text-center",
        inShell ? "min-h-[calc(100vh-4rem)]" : "min-h-screen",
      )}
      style={{ backgroundImage: "radial-gradient(#22232520 0.9px, transparent 0.9px)", backgroundSize: "22px 22px" }}>
      <div className="flex items-center justify-center gap-1" aria-hidden>
        <Digit>{left}</Digit>
        <Lottie
          src="/Lottie/neobrutalism/Alerts_Circle_lottie.json"
          autoplay
          loop
          speed={0.6}
          className={ALERT_SIZE}
        />
        <Digit>{right}</Digit>
      </div>
      <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.02em] text-primary md:text-4xl">{title}</h1>
      {message && <p className="mt-3 max-w-[48ch] text-base text-primary/65 md:text-lg">{message}</p>}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {action ?? (
          <>
            {onRetry ? (
              <button type="button" onClick={onRetry} className={`${ERROR_BUTTON} bg-white text-primary hover:bg-secondary`}>
                <RotateCcw className="h-4 w-4" />
                Try again
              </button>
            ) : (
              <button type="button" onClick={() => router.back()} className={`${ERROR_BUTTON} bg-white text-primary hover:bg-secondary`}>
                <ArrowLeft className="h-4 w-4" />
                Go back
              </button>
            )}
            <Link href={home} className={`${ERROR_BUTTON} bg-primary text-white`}>
              <Home className="h-4 w-4" />
              Go home
            </Link>
          </>
        )}
      </div>
      {reference && (
        <p className="mt-6 text-xs text-primary/50">
          Reference: <span className="select-all font-mono">{reference}</span>
        </p>
      )}
    </section>
  );
};

const Digit: FC<{ children: ReactNode }> = ({ children }) => (
  <span
    className="select-none text-[7.5rem] font-black leading-none tracking-[-0.06em] text-primary sm:text-[11rem] md:text-[14rem]"
    style={{ textShadow: "6px 6px 0 #e1f073" }}>
    {children}
  </span>
);

export default ErrorScreen;
