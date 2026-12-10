"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { apiGet, apiPost } from "@/app/lib/api/client";
import ProgressBar from "@/app/components/dashboard/ui/ProgressBar";
import { BUTTON_SOLID, CARD } from "@/app/components/dashboard/settings/settings-ui";
import { GUARANTEE_PROMISE, type GuaranteeStatus } from "@/app/lib/sales/types";
import { cn } from "@/lib/utils";

/**
 * The Pro interview guarantee on the billing screen, for Pro and Ultra (GET /api/billing/guarantee):
 * the promise word for word, two progress lines (applications, days), and "Claim my free Pro" once
 * every condition is met, which files a service request for Theo (POST /api/service-requests).
 */
export default function GuaranteeCard() {
  const [status, setStatus] = useState<GuaranteeStatus | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiGet<GuaranteeStatus>("/api/billing/guarantee", controller.signal).then(setStatus, () => undefined);
    return () => controller.abort();
  }, []);

  if (!status?.onPro) return null;

  const claim = async () => {
    setSending(true);
    setError(null);
    try {
      await apiPost("/api/service-requests", { kind: "guarantee" });
      setStatus({ ...status, claimed: true, eligible: false });
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That didn't go through. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const apps = Math.min(status.applications, status.applicationsNeeded);
  const days = Math.min(status.daysOnPro, status.daysNeeded);

  return (
    <section className={cn(CARD, "px-5 py-4")} aria-labelledby="guarantee-title">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="guarantee-title" className="text-sm font-bold text-primary">
            Interview guarantee
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-black/55">{GUARANTEE_PROMISE}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className="font-semibold text-black/60">Applications</span>
            <span className="tabular-nums text-black/45">
              {apps} of {status.applicationsNeeded}
            </span>
          </div>
          <ProgressBar value={Math.round((apps / status.applicationsNeeded) * 100)} height="h-1.5" />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className="font-semibold text-black/60">Days on Pro</span>
            <span className="tabular-nums text-black/45">
              Day {days} of {status.daysNeeded}
            </span>
          </div>
          <ProgressBar value={Math.round((days / status.daysNeeded) * 100)} height="h-1.5" />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/8 pt-3 text-xs text-black/50">
        {status.claimed ? (
          <p role="status" className="font-semibold text-primary">
            Claim received. Theo will email you within 48 hours.
          </p>
        ) : status.interviewed ? (
          <p>One of your applications reached an interview. That is what this is for.</p>
        ) : (
          <p>
            Counted from your tracker: applications sent with a tailored resume.{" "}
            <Link href="/terms#pro-interview-guarantee" className="underline underline-offset-2 hover:text-primary">
              Terms
            </Link>
          </p>
        )}
        {status.eligible ? (
          <button type="button" className={BUTTON_SOLID} onClick={claim} disabled={sending}>
            {sending ? "Sending..." : "Claim my free Pro"}
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-2 text-xs text-[#b23c26]">{error}</p> : null}
    </section>
  );
}
