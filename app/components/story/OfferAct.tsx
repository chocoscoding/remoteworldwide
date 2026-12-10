// The offer: every plan in one row, Pro recommended, priced quarterly, with the interview guarantee.
// The catalogue comes from fetchCatalogue (cached an hour), as on /pricing; the price and the button
// are /pricing's own client pieces, so the two pages can't disagree.

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import Eyebrow from "@/app/components/marketing/Eyebrow";
import CheckChip from "@/app/components/marketing/CheckChip";
import PlanCta from "@/app/components/pricing/PlanCta";
import { BillingIntervalProvider, PlanCardPrice } from "@/app/components/pricing/BillingInterval";
import { INTERVIEW_GUARANTEE, RECOMMENDED_PLAN, type PricingPlan } from "@/app/lib/pricing/catalogue";
import { H2 } from "./Acts";

/** As /pricing orders them: Ultra, Pro, Basic, Free; Pro first on a phone. */
const ORDER = ["ultra", "pro", "basic", "free"];
const rank = (key: string) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);

/** A plan line that only restates the monthly credits: left off here, the cards stay short. */
const CREDITS_FEATURE = /^\s*[\d,]+\s+(ai\s+)?credits\b/i;
const HIDDEN_FEATURE = /referral|early access/i;

export default function OfferAct({ plans }: { plans: PricingPlan[] }) {
  const sorted = [...plans].sort((a, b) => rank(a.key) - rank(b.key));
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-24 md:pt-32" aria-labelledby="offer-heading">
      <div className="mx-auto mb-10 max-w-[720px] text-center">
        <Eyebrow>The offer</Eyebrow>
        <h2 id="offer-heading" className={H2}>
          Start free. Go Pro when you&apos;re ready to land it.
        </h2>
      </div>
      {/* Quarterly: one quarter covers most searches. */}
      <BillingIntervalProvider initial="quarter">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sorted.map((plan) => {
            const featured = plan.key === RECOMMENDED_PLAN;
            const features = plan.features.filter((f) => !HIDDEN_FEATURE.test(f) && !CREDITS_FEATURE.test(f)).slice(0, 4);
            return (
              <div
                key={plan.key}
                className={cn(
                  "flex flex-col rounded-[20px] p-6 text-primary",
                  featured ? "max-sm:order-first bg-secondary br-bold" : "border border-primary/10 bg-white",
                )}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg font-bold">{plan.name}</p>
                  {featured ? (
                    <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-secondary">Recommended</span>
                  ) : null}
                </div>
                <PlanCardPrice plan={plan} featured={featured} />
                <ul className="mb-6 mt-5 flex flex-1 flex-col gap-2.5">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm leading-snug">
                      <CheckChip size="sm" tone={featured ? "white" : "lime"} className="mt-px" />
                      <span className={featured ? "text-primary" : "text-primary/85"}>{feature}</span>
                    </li>
                  ))}
                </ul>
                {featured ? (
                  <p className="-mt-2 mb-5 flex items-start gap-2 text-xs font-semibold leading-snug">
                    <ShieldCheck className="mt-px h-4 w-4 flex-none" aria-hidden />
                    Interview guarantee: 60 days, 50 applications, or Pro stays free
                  </p>
                ) : null}
                <PlanCta planKey={plan.key} planName={plan.name} featured={featured} />
              </div>
            );
          })}
        </div>
      </BillingIntervalProvider>

      <div className="mx-auto mt-6 flex max-w-[860px] items-start gap-3 rounded-[20px] border border-primary/10 bg-white px-6 py-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 flex-none" aria-hidden />
        <p className="text-sm leading-relaxed text-primary/80">
          <span className="font-bold text-primary">The interview guarantee.</span> {INTERVIEW_GUARANTEE}
        </p>
      </div>
      <div className="mt-6 flex justify-center">
        <Link
          href="/pricing"
          className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-primary underline decoration-secondary2 decoration-2 underline-offset-4 hover:decoration-primary">
          Compare every plan
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
