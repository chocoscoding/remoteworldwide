"use client";

import { FC, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/app/lib/query/keys";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { Check, CreditCard, Tag, Zap } from "lucide-react";
import {
  forgetOfferToken,
  isOfferToken,
  offerCovers,
  offerHeadline,
  offerUntil,
  storedOfferToken,
  usableGrant,
  type CurrentOffer,
  type OfferGrantView,
} from "@/app/lib/mail/userMail";
import { cn } from "@/lib/utils";
import ProgressBar from "@/app/components/dashboard/ui/ProgressBar";
import { BillingSwitch, PERIOD_SUFFIX, PERIOD_WORDS } from "@/app/components/pricing/BillingInterval";
import { BILLING_ORDER, RECOMMENDED_PLAN, aboutMoney, perCredit, perMonthCents, periodCents, runningSale, saleLastDay, salePackCents, salePlanCents, savingLabels } from "@/app/lib/pricing/catalogue";
import { boostEndsAt, proUntilLabel } from "@/app/lib/settings/boost";
import type { BillingInterval, Plan } from "@/app/lib/settings/types";
import { useFeatureAccess } from "@/app/lib/settings/useFeatureAccess";
import { useBilling } from "../BillingProvider";
import { creditMeter } from "@/app/lib/settings/creditMeter";
import GuaranteeCard from "@/app/components/dashboard/billing/GuaranteeCard";
import { BUTTON_OUTLINE, BUTTON_SOLID, CARD, SettingsRow, SettingsSection } from "@/app/components/dashboard/settings/settings-ui";

const money = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);

const day = (date: Date | null) => (date ? date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : null);

/** A plan feature that only restates its monthly credits ("200 AI credits a month"), shown once under the price instead. */
const CREDITS_FEATURE = /^\s*[\d,]+\s+(ai\s+)?credits\b/i;

/** What one period of a plan costs on the given billing. */
const periodPrice = (p: Plan, billing: BillingInterval) => periodCents(p, billing);

/** "Ultra", "Ultra, billed quarterly" or "Ultra, billed yearly". */
const planLabel = (name: string, billing: BillingInterval | null) =>
  billing === "year" ? `${name}, billed yearly` : billing === "quarter" ? `${name}, billed quarterly` : name;

/** Shortest billing first, as the up-only rule reads it. */
const billingRank = (billing: BillingInterval) => BILLING_ORDER.indexOf(billing);

/** If the confirm call is slow or the webhook is what lands, look again a few times. */
const RETURN_REFETCH_MS = [1500, 4000, 9000];

const INTERVAL_WORDS: Record<string, string> = { month: "monthly", quarter: "quarterly", year: "yearly" };

/** "Pro or Ultra", "Pro, Basic or Ultra". */
const orList = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}` : (words[0] ?? ""));

/**
 * @param initialBilling The billing picked on /pricing, when the visitor came from there (`?billing=quarter|year`).
 * @param pickedPlan The plan picked on /pricing (`?plan=`), whose checkout opens on arrival.
 * @param returned Back from Stripe: Checkout paid ("success"), abandoned ("canceled"), or the portal ("portal").
 * @param sessionId The Checkout session Stripe sent back with "success", which the backend confirms.
 * @param offerToken A personal offer from a mail (`?offer=`): shown as a banner when the backend says
 *   it is this person's, unexpired and unused, and sent with a checkout it covers.
 */
const BillingClient: FC<{
  initialBilling?: BillingInterval;
  pickedPlan?: string;
  returned?: "success" | "canceled" | "portal";
  sessionId?: string;
  offerToken?: string;
}> = ({
  initialBilling,
  pickedPlan,
  returned,
  sessionId,
  offerToken: offerParam,
}) => {
  const { remaining } = useFeatureAccess();
  const { subscription, plan, plans, creditPacks, invoices, busy, buyPlan, buyCredits, cancelPlan, openPortal, payments = false, manageBilling = false, sale: billingSale } = useBilling();
  // The holiday sale, only where a card checkout charges it (backend stripeBillingService).
  const sale = payments ? runningSale(billingSale) : null;
  const router = useRouter();
  const queryClient = useQueryClient();

  // The personal offer: the address's, else one kept from an earlier page (app/lib/mail/userMail.ts,
  // stored by the tracker when a page loads with `?offer=`). Read once: the address loses `?offer=`
  // when this screen tidies it away. Back from a paid checkout, the kept one is spent (dropped below).
  // Not rendered itself, so reading the browser's storage here can't upset hydration.
  const [offerToken] = useState(() => (isOfferToken(offerParam) ? offerParam : returned === "success" ? null : storedOfferToken()));
  const [offer, setOffer] = useState<{ loading: boolean; grant: OfferGrantView | null }>(() => ({ loading: offerToken !== null, grant: null }));
  useEffect(() => {
    if (!offerToken) return;
    let live = true;
    // No grant (not theirs, expired, used, or anything else the backend says) shows nothing, and
    // the kept token goes. A failed request keeps it for the next visit.
    apiGet<CurrentOffer>(`/api/mail/offers/current?token=${encodeURIComponent(offerToken)}`).then(
      (answer) => {
        const grant = usableGrant(answer?.grant);
        if (!grant) forgetOfferToken(offerToken);
        if (live) setOffer({ loading: false, grant });
      },
      () => live && setOffer({ loading: false, grant: null }),
    );
    return () => {
      live = false;
    };
  }, [offerToken]);
  // A card subscriber's plan changes are charged in place, not on Stripe's checkout page, so an offer never rides on them.
  const offerGrant = manageBilling ? null : offer.grant;
  /** The token, for a checkout the offer covers; nothing otherwise, so the checkout goes ahead at the plain price. */
  const offerFor = (planKey: string, billing: BillingInterval) => (offerToken && offerGrant && offerCovers(offerGrant, planKey, billing) ? offerToken : undefined);
  const choosePlan = (planKey: string, billing: BillingInterval) => buyPlan(planKey, billing, offerFor(planKey, billing));

  // Coming back from Stripe: ask the backend to check with Stripe (so it works without the webhook),
  // say what happened, refetch, and drop the query so a reload doesn't say it again.
  useEffect(() => {
    if (!returned) return;
    toast.dismiss();
    const refresh = () => void queryClient.invalidateQueries({ queryKey: qk.billing.all });
    if (returned === "success") {
      forgetOfferToken();
      toast.success("Payment received", { description: "Your plan and credits will show here in a moment." });
      if (sessionId) void apiPost("/api/billing/checkout/confirm", { sessionId }).then(refresh, refresh);
    } else if (returned === "canceled") {
      toast("Checkout closed", { description: "Nothing was charged." });
    } else {
      void apiPost("/api/billing/sync").then(refresh, refresh);
    }
    const timers = RETURN_REFETCH_MS.map((ms) => setTimeout(refresh, ms));
    router.replace("/dashboard/settings/billing", { scroll: false });
    return () => timers.forEach(clearTimeout);
  }, [returned, sessionId, router, queryClient]);

  // A card subscriber opening this screen: re-read the subscription from Stripe once, so an upgrade
  // paid on Stripe's invoice page, a renewal or a cancellation shows without waiting on the webhook.
  useEffect(() => {
    if (!manageBilling || returned) return;
    void apiPost("/api/billing/sync").then(() => queryClient.invalidateQueries({ queryKey: qk.billing.all }), () => undefined);
    // Once per visit: the overview it refreshes must not trigger it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { creditBalance, monthlyCredits, pendingPlanKey } = subscription;
  // A streak gift's day of Pro raises `tier` while it runs, but not the plan paid for, which is
  // what this screen is about: a Free account on a day of Pro is still on Free here.
  // Read once per visit: render stays pure, and a day of Pro that ends mid-visit shows until the next one.
  const [now] = useState(() => Date.now());
  const boostEnds = boostEndsAt(subscription.boostUntil, now);
  const paidPlanless =
    subscription.status !== "active" ||
    !subscription.planKey ||
    subscription.planKey === "free" ||
    (subscription.provider === "waitlist" && subscription.periodEnd !== null && new Date(subscription.periodEnd).getTime() <= now);
  // Free is everyone without an active paid plan; its allowance comes from the Free plan row.
  const onFree = (subscription.tier ?? "free") === "free" || (boostEnds !== null && paidPlanless);
  const currentKey = onFree ? "free" : subscription.planKey;
  const interval: BillingInterval = subscription.interval ?? "month";
  const pendingInterval: BillingInterval = subscription.pendingInterval ?? "month";
  // Which prices the plan cards show: what they picked on /pricing, else how they pay now.
  const [billing, setBilling] = useState<BillingInterval>(initialBilling ?? (onFree ? "month" : interval));
  // Where the plan paid for sits in the catalogue; nothing below it is offered.
  const currentIndex = Math.max(0, plans.findIndex((p) => p.key === currentKey));
  const nextRefill = !onFree ? day(subscription.nextRefillAt) : null;
  // Used against everything held this period: the allowance plus bought and earned credits.
  const { total: heldThisPeriod, usedPct } = creditMeter(subscription);
  const renews = onFree ? null : day(subscription.periodEnd);
  // Packs cost several times a plan's credit: say so, with Pro's own number, while Pro is above them.
  const pro = plans.find((p) => p.key === RECOMMENDED_PLAN);
  const cheapestPlanLine =
    pro && pro.monthlyCredits > 0 && plans.findIndex((p) => p.key === RECOMMENDED_PLAN) > currentIndex
      ? `On ${pro.name} a credit works out at ${perCredit(pro.priceCents, pro.monthlyCredits, pro.currency)}.`
      : null;

  // Arriving from a plan button on /pricing: open Stripe's checkout for that plan, as the button
  // promised. Only for someone not yet paying by card, whose choice goes to Stripe's page and charges
  // nothing until they pay there. A card subscriber's "Upgrade" charges at once, so that never fires
  // on page load: they get the plans in view and press it themselves, as they do for anything this
  // screen would not offer (a lower plan, or payments not on).
  const pickHandled = useRef(false);
  useEffect(() => {
    // With a personal offer in the address too, wait for its answer so the checkout can carry it.
    if (!pickedPlan || returned || pickHandled.current || offer.loading) return;
    pickHandled.current = true;
    // Dropped first, so Back from Stripe's page lands here without opening it again.
    router.replace("/dashboard/settings/billing", { scroll: false });
    const index = plans.findIndex((p) => p.key === pickedPlan);
    const picked = plans[index];
    const checkout = payments && !manageBilling && picked !== undefined && picked.priceCents > 0 && (onFree || index > currentIndex);
    if (checkout) choosePlan(picked.key, billing);
    else document.getElementById("plans")?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Once per visit, with what the page opened on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offer.loading]);

  return (
    <>
      <SettingsSection
        title="Your plan"
        description={
          onFree
            ? `You're on Free: ${monthlyCredits || "a few"} credits a month, topped back up at the start of each month. Pick a plan below for more.`
            : plan
              ? `${plan.name}: ${money(periodPrice(plan, interval), plan.currency)} ${PERIOD_WORDS[interval]}. ${
                  interval === "quarter"
                    ? "Credits refill every month, and unused ones roll over until the quarter ends."
                    : "Credits refill every month and don't roll over."
                }`
              : "Your plan is active."
        }
        action={
          manageBilling ? (
            <button type="button" className={BUTTON_OUTLINE} onClick={openPortal} disabled={busy}>
              <CreditCard className="h-3.5 w-3.5" />
              Manage billing
            </button>
          ) : !onFree && !subscription.cancelAtPeriodEnd ? (
            <button type="button" className={BUTTON_OUTLINE} onClick={cancelPlan} disabled={busy}>
              Cancel plan
            </button>
          ) : undefined
        }>
        {offerGrant ? (
          <div className={cn(CARD, "mb-4 flex items-start gap-2.5 border-[#cddd54] bg-[#f6faea] px-4 py-3")} role="status">
            <Tag className="mt-0.5 h-4 w-4 flex-none text-primary" aria-hidden />
            <p className="text-xs leading-relaxed text-black/65">
              {/* Local time: fetched in the browser, so the reader's own zone. */}
              <span className="font-bold text-primary">{offerHeadline(offerGrant)}</span>, until {offerUntil(offerGrant.expiresAt)}. Applied when you choose{" "}
              {offerGrant.plans.length ? orList(offerGrant.plans.map((k) => plans.find((p) => p.key === k)?.name ?? k)) : "a plan"}
              {offerGrant.intervals.length ? `, billed ${orList(offerGrant.intervals.map((i) => INTERVAL_WORDS[i] ?? i))}` : ""}.
            </p>
          </div>
        ) : null}
        {boostEnds ? (
          <div className={cn(CARD, "mb-4 flex items-center gap-2.5 border-[#cddd54] bg-[#f6faea] px-4 py-3")}>
            <Zap className="h-4 w-4 flex-none text-primary" aria-hidden />
            <p className="text-xs leading-relaxed text-black/65">
              {/* Local time: the server's render can't know the zone. */}
              <span className="font-bold text-primary" suppressHydrationWarning>
                Pro until {proUntilLabel(boostEnds)}
              </span>
              , from your streak gift. Interview prep, likely questions and every Pro feature are on till then.
            </p>
          </div>
        ) : null}

        <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-black/8 pb-4">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-black/40">Credits left</p>
            <p className="mt-1 text-3xl font-bold text-primary tabular-nums">{creditBalance}</p>
          </div>
          <div className="text-right text-xs text-black/45">
            {nextRefill ? (
              <p>
                Next {monthlyCredits} credits {nextRefill}
              </p>
            ) : null}
            {renews && subscription.cancelAtPeriodEnd ? (
              <p>Ends {renews}</p>
            ) : renews && subscription.scheduledInterval === "month" ? (
              <p>Monthly billing from {renews}</p>
            ) : renews ? (
              <p>Renews {renews}</p>
            ) : null}
          </div>
        </div>

        {heldThisPeriod > 0 ? (
          <>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-xs font-semibold text-black/60">This period</span>
              <span className="text-xs text-black/45 tabular-nums">{usedPct}% used</span>
            </div>
            <ProgressBar value={usedPct} fillColor={usedPct > 80 ? "#cddd54" : "#e1f073"} height="h-2" />
          </>
        ) : (
          <p className="py-1 text-sm text-black/50">No credits yet. Subscribe or buy a top-up pack to start using the AI tools.</p>
        )}

        {remaining !== null && <p className="mt-4 text-sm">
          {remaining} of 3 resume fit checks left this month. Each successful check uses one credit.
          {" "}<a href="#plans" className="font-semibold underline">Remove the monthly limit with Basic</a>
        </p>}

        {pendingPlanKey && !payments ? (
          <div className={cn(CARD, "mt-4 bg-[#fbfbf7] px-4 py-3 text-xs leading-relaxed text-black/60")}>
            {planLabel(plans.find((p) => p.key === pendingPlanKey)?.name ?? pendingPlanKey, pendingInterval)} is reserved for you. Card payments aren&apos;t connected yet. We&apos;ll be
            in touch to finish it, and your credits land the moment it clears.
          </div>
        ) : null}
      </SettingsSection>

      {/* The Pro interview guarantee: Pro and Ultra only. The card asks the backend, which decides (legacy plan keys included), and shows nothing otherwise. */}
      {!onFree && currentKey !== "basic" ? <GuaranteeCard /> : null}

      <SettingsSection
        id="plans"
        title="Plans"
        description="Pay monthly, quarterly or yearly for less. Credits refill every month on all three, and on quarterly unused ones roll over until the quarter ends. Cancel whenever."
        action={<BillingSwitch value={billing} onChange={setBilling} savings={sale ? undefined : savingLabels(plans)} size="sm" />}>
        {sale ? (
          <p className="mb-3 rounded-xl border border-[#c62828]/25 bg-[#fff6f5] px-4 py-2.5 text-xs leading-relaxed text-primary">
            <span className="font-bold text-[#c62828]">Holiday sale:</span> {sale.percentOff}% off every paid plan and top-up until {saleLastDay(sale)}. Subscribe in
            the sale and keep the price on every renewal.
          </p>
        ) : null}
        <div className="grid gap-3 py-1 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p, index) => {
            const samePlan = p.key === currentKey;
            // Free is current however it's shown; a paid plan only on the billing it's paid on.
            const current = samePlan && (onFree || billing === interval);
            // With card payments a pending row is only an open Checkout, which may have been closed.
            const pending = !payments && p.key === pendingPlanKey && pendingInterval === billing;
            const longer = billing !== "month" && p.priceCents > 0;
            // Plans only move up (the backend refuses the rest): billing only gets longer (monthly,
            // quarterly, yearly), on a higher plan or the same plan. The one way back is the same plan
            // from quarterly to monthly (owner, 2026-10-26), booked for the quarter's end.
            const switchBack = !onFree && samePlan && interval === "quarter" && billing === "month" && !subscription.cancelAtPeriodEnd;
            const booked = subscription.scheduledInterval === "month";
            const allowed =
              onFree ||
              switchBack ||
              (billingRank(billing) >= billingRank(interval) && (index > currentIndex || (samePlan && billingRank(billing) > billingRank(interval))));
            const action =
              current && booked
                ? "Keep quarterly"
                : current || !allowed || p.priceCents <= 0 || (switchBack && booked)
                  ? null
                  : switchBack
                    ? "Switch to monthly"
                    : samePlan
                      ? billing === "year"
                        ? "Switch to yearly"
                        : "Switch to quarterly"
                      : onFree
                        ? `Choose ${p.name}`
                        : `Upgrade to ${p.name}`;
            // The credits line under the price says it once; the features don't repeat it.
            const features = p.features.filter((f) => !CREDITS_FEATURE.test(f));
            // Pro leads for anyone below it (owner, 2026-10-17), the way it does on /pricing.
            const recommended = p.key === RECOMMENDED_PLAN && index > currentIndex && !current;
            // A plan you can choose shows the sale price it will be charged at; your own plan shows its list price.
            const listPrice = longer ? periodPrice(p, billing) : p.priceCents;
            const salePrice = action && !switchBack ? salePlanCents(sale, p.key, billing) : null;
            return (
              <div
                key={p.key}
                className={cn(
                  "flex flex-col rounded-2xl bg-white p-5",
                  current ? "br-shadow bg-[#fbfbf7]" : recommended ? "bg-[#e1f073] br-shadow" : "border border-black/10",
                )}>
                <div className="flex min-h-5 items-center justify-between gap-2">
                  <p className="text-sm font-bold text-primary">{p.name}</p>
                  {current ? (
                    <span className="rounded-full bg-[#e1f073] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#222325]">Current</span>
                  ) : recommended ? (
                    <span className="rounded-full bg-[#222325] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#e1f073]">Recommended</span>
                  ) : null}
                </div>
                <p className="mt-3 flex items-baseline gap-1.5 text-3xl font-bold leading-none text-primary tabular-nums">
                  {salePrice !== null ? (
                    <s className="text-base text-black/40 decoration-2">
                      <span className="sr-only">Was </span>
                      {money(listPrice, p.currency)}
                    </s>
                  ) : null}
                  <span>
                    {salePrice !== null ? <span className="sr-only">Now </span> : null}
                    {money(salePrice ?? listPrice, p.currency)}
                  </span>
                  <span className="text-xs font-semibold text-black/45">{longer ? PERIOD_SUFFIX[billing] : "/month"}</span>
                </p>
                <p className="mt-2 text-xs text-black/55 tabular-nums">
                  <span className="font-semibold text-primary">{p.monthlyCredits} credits</span> every month
                  {p.priceCents > 0 && p.monthlyCredits > 0 ? (
                    <span className="block text-black/45">{perCredit(perMonthCents(p, billing), p.monthlyCredits, p.currency)} per credit</span>
                  ) : null}
                  {longer ? (
                    <span className="block text-black/45">
                      about {aboutMoney(salePrice !== null ? Math.round(salePrice / (billing === "year" ? 12 : 3)) : perMonthCents(p, billing), p.currency)} a month
                    </span>
                  ) : null}
                </p>
                <ul className="mt-4 flex flex-1 flex-col gap-2 border-t border-black/8 pt-4">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs leading-relaxed text-black/70">
                      <span className="mt-0.5 grid h-3.5 w-3.5 flex-none place-content-center rounded-full border border-[#222325] bg-[#e1f073]">
                        <Check className="h-2 w-2 text-[#222325]" strokeWidth={4} />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                {switchBack && booked ? (
                  <p className="mt-5 text-xs font-semibold text-black/55">Starts {renews}</p>
                ) : switchBack && !booked ? (
                  <p className="mt-5 text-xs text-black/45">From {renews}, when your quarter ends</p>
                ) : null}
                {action ? (
                  <button type="button" className={cn(BUTTON_SOLID, switchBack ? "mt-2" : "mt-5")} onClick={() => choosePlan(p.key, billing)} disabled={busy || pending}>
                    {pending ? "Reserved" : action}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        id="credits"
        title="Buy more credits"
        description={`Top-ups add credits and keep your current plan’s feature limits. They never expire. They are spent only after your monthly allowance runs out.${cheapestPlanLine ? ` ${cheapestPlanLine}` : ""}`}>
        <div className="grid gap-3 py-1 sm:grid-cols-3">
          {creditPacks.map((pack) => (
            <div key={pack.key} className={cn(CARD, "flex flex-col p-4")}>
              <p className="text-sm font-bold text-primary tabular-nums">{pack.credits} credits</p>
              <p className="mt-1 flex items-baseline gap-1.5 text-lg font-bold text-primary tabular-nums">
                {salePackCents(sale, pack.key) !== null ? (
                  <s className="text-sm text-black/40 decoration-2">
                    <span className="sr-only">Was </span>
                    {money(pack.priceCents, "USD")}
                  </s>
                ) : null}
                <span>{money(salePackCents(sale, pack.key) ?? pack.priceCents, "USD")}</span>
              </p>
              <p className="mb-4 text-xs text-black/45 tabular-nums">{perCredit(salePackCents(sale, pack.key) ?? pack.priceCents, pack.credits)} per credit</p>
              <button type="button" className={BUTTON_OUTLINE} onClick={() => buyCredits(pack.key)} disabled={busy}>
                <Zap className="h-3.5 w-3.5" />
                Buy
              </button>
            </div>
          ))}
        </div>
      </SettingsSection>

      {payments ? (
        <SettingsSection title="Payment method" description="Cards are handled by Stripe. We never see or store your card number.">
          <SettingsRow
            label="Card, receipts and cancelling"
            hint={manageBilling ? "Update your card, download receipts, switch plan or cancel." : "You add a card when you choose a plan or buy credits."}>
            {manageBilling ? (
              <button type="button" className={BUTTON_OUTLINE} onClick={openPortal} disabled={busy}>
                <CreditCard className="h-3.5 w-3.5" />
                Manage billing
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/45">
                <CreditCard className="h-3.5 w-3.5" />
                None yet
              </span>
            )}
          </SettingsRow>
        </SettingsSection>
      ) : (
        <SettingsSection title="Payment method" description="Card payments are not connected yet.">
          <SettingsRow label="Card on file" hint="Choosing a plan reserves it; we settle payment with you directly for now.">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/45">
              <CreditCard className="h-3.5 w-3.5" />
              None
            </span>
          </SettingsRow>
        </SettingsSection>
      )}

      <SettingsSection title="Invoices">
        {invoices.length === 0 ? (
          <p className="py-2 text-sm text-black/50">Nothing yet. Completed payments show up here.</p>
        ) : (
          invoices.map((inv) => (
            <SettingsRow
              key={inv.id}
              label={day(inv.completedAt) ?? day(inv.createdAt) ?? ""}
              hint={
                inv.kind === "subscription"
                  ? `${plans.find((p) => p.key === inv.planKey)?.name ?? inv.planKey} plan${inv.interval === "year" ? ", yearly" : inv.interval === "quarter" ? ", quarterly" : ""}`
                  : `${inv.credits} credits`
              }>
              <span className="text-sm font-semibold text-primary tabular-nums">{money(inv.amountCents, inv.currency)}</span>
            </SettingsRow>
          ))
        )}
      </SettingsSection>
    </>
  );
};

export default BillingClient;
