"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, Check } from "lucide-react";
import { apiGet, apiPost } from "@/app/lib/api/client";
import type { SprintStatus } from "@/app/lib/sales/types";
import { cn } from "@/lib/utils";

const JOINED = "You're in. Day 1 lands in your inbox on Monday 4 January.";
const LOGIN = `/login?next=${encodeURIComponent("/sprint")}&via=sprint`;

/**
 * The /sprint page's one moving part. Signed out, "Join the sprint" goes to the login page and
 * back here; signed in, it joins (POST /api/mail/sprint/join, a mail tag) and says so. Someone who
 * already joined sees that on arrival (GET /api/mail/sprint/status).
 */
export default function SprintJoin({ className, dark = false }: { className?: string; dark?: boolean }) {
  const { status } = useSession();
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    const controller = new AbortController();
    apiGet<SprintStatus>("/api/mail/sprint/status", controller.signal).then((s) => setJoined(s.joined), () => undefined);
    return () => controller.abort();
  }, [status]);

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiPost<SprintStatus>("/api/mail/sprint/join");
      setJoined(true);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That didn't go through. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const button = cn(
    "inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold br-shadow-press",
    dark ? "bg-secondary text-primary br-white" : "bg-primary text-white br-lime",
  );

  if (joined) {
    return (
      <p role="status" className={cn("inline-flex items-center gap-2 text-sm font-bold", dark ? "text-secondary" : "text-primary", className)}>
        <Check className="h-4 w-4" aria-hidden /> {JOINED}
      </p>
    );
  }

  return (
    <div className={className}>
      {status === "authenticated" ? (
        <button type="button" onClick={join} disabled={busy} className={cn(button, "disabled:opacity-60")}>
          {busy ? "Joining..." : "Join the sprint"} <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        <Link href={LOGIN} className={button} aria-disabled={status === "loading"}>
          Join the sprint <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
      {error ? <p className={cn("mt-2 text-xs", dark ? "text-[#f3c4b8]" : "text-[#b23c26]")}>{error}</p> : null}
    </div>
  );
}
