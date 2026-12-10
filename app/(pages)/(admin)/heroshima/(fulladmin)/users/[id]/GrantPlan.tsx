"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { grantPlan } from "@/libs/sales-admin";
import { GRANT_DAY_CHIPS, GRANT_DAYS_MAX, GRANT_PLANS, GRANT_REASON_MAX, type GrantPlanKey } from "@/app/lib/sales/types";
import { cn } from "@/lib/utils";

const PLAN_NAMES: Record<GrantPlanKey, string> = { basic: "Basic", pro: "Pro", ultra: "Ultra" };

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null);

/**
 * Gives this person a paid plan by hand (POST /api/admin/billing/grant): a plan, how many days, and
 * why. It runs from now, nothing renews it, and it ends on its own. The backend refuses an account
 * that pays through Stripe. Two steps: fill it in, then confirm what will happen.
 */
export default function GrantPlan({
  userId,
  tier,
  status,
  periodEnd,
  provider,
}: {
  userId: string;
  tier: string;
  status: string;
  periodEnd: string | null;
  provider: string | null;
}) {
  const router = useRouter();
  const [planKey, setPlanKey] = useState<GrantPlanKey>("pro");
  const [days, setDays] = useState(30);
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // Read once: render stays pure, and the confirm line's end date is a day count from about now.
  const [now] = useState(() => Date.now());

  const stripe = provider === "stripe" && status === "active";
  const valid = days >= 1 && days <= GRANT_DAYS_MAX && reason.trim().length > 0 && reason.length <= GRANT_REASON_MAX;
  const ends = new Date(now + days * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const current = `${tier[0].toUpperCase()}${tier.slice(1)}${status === "active" && periodEnd ? `, to ${day(periodEnd)}` : ""}${provider ? ` (${provider})` : ""}`;

  const submit = () =>
    start(async () => {
      setError(null);
      setDone(null);
      const result = await grantPlan({ userId, planKey, days, reason });
      if (result.error !== null) {
        setError(result.error);
        setConfirming(false);
        return;
      }
      setDone(`${PLAN_NAMES[planKey]} granted to ${day(result.data.periodEnd)}.`);
      setConfirming(false);
      setReason("");
      router.refresh();
    });

  const chip = (active: boolean) =>
    cn(
      "rounded-md border px-2.5 py-1 text-xs font-bold transition-colors",
      active ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black",
    );

  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-xs text-gray-600">
        Now: <strong className="text-gray-900">{current}</strong>
      </p>
      {stripe ? (
        <p className="text-xs text-gray-500">Pays through Stripe. Change the plan in Stripe instead.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {GRANT_PLANS.map((key) => (
              <button key={key} type="button" className={chip(planKey === key)} onClick={() => setPlanKey(key)} disabled={pending}>
                {PLAN_NAMES[key]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {GRANT_DAY_CHIPS.map((n) => (
              <button key={n} type="button" className={chip(days === n)} onClick={() => setDays(n)} disabled={pending}>
                {n} days
              </button>
            ))}
            <label className="ml-1 flex items-center gap-1 text-xs text-gray-600">
              <input
                type="number"
                min={1}
                max={GRANT_DAYS_MAX}
                value={days}
                onChange={(e) => setDays(Math.max(0, Math.min(GRANT_DAYS_MAX, Math.floor(Number(e.target.value) || 0))))}
                className="w-16 rounded-md border border-gray-300 px-2 py-1 text-xs tabular-nums outline-none focus:border-black"
                aria-label="Days"
                disabled={pending}
              />
              days
            </label>
          </div>
          <input
            type="text"
            value={reason}
            maxLength={GRANT_REASON_MAX}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (kept with the grant)"
            className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs outline-none focus:border-black"
            disabled={pending}
          />
          {error && <p className="text-xs text-[#b23c26]">{error}</p>}
          {done && <p role="status" className="text-xs font-semibold text-[#3d6b12]">{done}</p>}
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
              <p className="text-xs text-gray-700">
                {PLAN_NAMES[planKey]} from now to <strong>{ends}</strong>, with its monthly allowance. Replaces the current plan.
              </p>
              <button type="button" onClick={submit} disabled={pending} className="rounded-md bg-black px-3 py-1.5 text-xs font-bold text-[#e1f073] disabled:opacity-50">
                {pending ? "Granting..." : "Confirm grant"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} disabled={pending} className="text-xs font-semibold text-gray-600 hover:text-black">
                Back
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={!valid || pending}
                className="rounded-md border border-black bg-white px-3 py-1.5 text-xs font-bold text-black transition-colors hover:bg-black hover:text-[#e1f073] disabled:opacity-40">
                Grant plan
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
