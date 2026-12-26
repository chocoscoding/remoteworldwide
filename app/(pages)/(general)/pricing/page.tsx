import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Crown,
  Plus,
  ShieldCheck,
  Rocket,
  Sparkle,
  Sprout,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { absoluteUrl } from "@/app/lib/seo";
import PlanCta from "@/app/components/pricing/PlanCta";
import CreditEstimator from "@/app/components/pricing/CreditEstimator";
import FaqList from "@/app/components/pricing/FaqList";
import PlanComparison from "@/app/components/pricing/PlanComparison";
import CheckChip from "@/app/components/marketing/CheckChip";
import { BillingIntervalProvider, BillingToggle, PlanCardPrice } from "@/app/components/pricing/BillingInterval";
import HolidayCard from "@/app/components/pricing/holiday/HolidayCard";
import FallingSnow from "@/app/components/pricing/holiday/FallingSnow";
import SleighFlyby from "@/app/components/pricing/holiday/SleighFlyby";
import { PanelLights, SaleBadge, SaleSticker, SnowDrifts } from "@/app/components/pricing/holiday/HolidayDecor";
import {
  AUTOFILL_ATS,
  CREDITS_PER_INVITE,
  INTERVIEW_GUARANTEE,
  RECOMMENDED_PLAN,
  fetchCatalogue,
  money,
  perCredit,
  runningSale,
  saleLastDay,
  salePackCents,
  type PricingPlan,
  type PricingSale,
} from "@/app/lib/pricing/catalogue";

// The catalogue is cached for an hour inside fetchCatalogue; the page follows it.
export const revalidate = 3600;

// The page title takes the root template ("%s | Remote Worldwide"); social cards get the full name.
const TITLE = "Pricing | Remote Worldwide";
const DESCRIPTION =
  "Compare Remote Worldwide plans, AI credits and interview practice. Start free or choose monthly, quarterly or yearly billing. Cancel anytime.";

export const metadata: Metadata = {
  title: "Pricing",
  description: DESCRIPTION,
  alternates: { canonical: "/pricing" },
  openGraph: {
    type: "website",
    url: absoluteUrl("/pricing"),
    title: TITLE,
    description: DESCRIPTION,
    images: [absoluteUrl("/api/og/job")],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
};

/** The small brand square beside each plan's name. A plan the page doesn't know gets the sparkle. */
const OUTCOMES: Record<string,string> = {
  free:"Find your next opportunity.",
  basic:"Make every application stronger.",
  pro:"Get in front of hiring teams.",
  ultra:"Put your job search on autopilot.",
};
const PLAN_ICONS: Record<string, LucideIcon> = { free: Sprout, basic: Zap, pro: Rocket, ultra: Crown };

/** Each card's snow has its own shape during the holiday sale. */
const SNOW_SEEDS: Record<string, number> = { free: 3, basic: 11, pro: 23, ultra: 37 };

/** Three plans or four, from the catalogue: four columns on desktop, two by two on a tablet, one on a phone. */
const PLAN_GRID: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

/** Show the free tier first, followed by the paid plans. */
const CARD_ORDER = ["free","basic","pro","ultra"];
const cardRank = (key: string) => {
  const index = CARD_ORDER.indexOf(key);
  return index === -1 ? CARD_ORDER.length : index;
};

const FAQ: { q: string; a: React.ReactNode }[] = [
  {q:"What can I check before signing up?", a:"See company hiring scores and preview a resume bullet from public GitHub work. Guests can also run one free resume fit check per IP address."},
  {q:"How do Agent, MCP and Autopilot use credits?",a:"Your plan unlocks tools. Paid actions draw from the same balance wherever you use them. Buying credits does not unlock a higher plan. Set spending limits for Agent, connected assistants and individual routines. Automatic submissions depend on availability and supported application forms."},
  {q:"Does referral search use credits?", a:"You can draft a referral request for free. Contact searches start on Pro and can use credits. A search that finds no contacts costs nothing."},
  {
    q: "What do I get on Free?",
    a: "The job board, autofill from your profile and saved answers, application tracking and drafts, one resume and one cover letter, and 15 AI credits a month, topped back up to 15 at the start of each month. You can check your resume against three jobs a month and get five Agent replies. Basic adds AI answers and daily planning. Pro adds referral research and applications you approve.",
  },
  {
    q: "Is autofill on every plan?",
    a: "Yes. Filling a form from your profile and your approved saved answers works on every plan, including Free, as often as you like. AI answers to new questions start on Basic.",
  },
  {
    q: "How does quarterly billing work?",
    a: "You pay for three months at once, for less than three monthly payments: Basic $45, Pro $80 and Ultra $150. Your monthly allowance still arrives every month, and unused credits roll over to the next month until the quarter ends. Then the leftover allowance resets and a fresh quarter starts. Most searches take 2–3 months, so one quarter usually covers yours.",
  },
  {
    q: "Do unused credits roll over?",
    a: "On quarterly plans, yes, within the quarter: what you don't use one month is still there the next, until the quarter ends. On monthly and yearly plans the allowance refills each month and doesn't roll over. Credits from top-up packs never expire on any plan, and they're only spent once your allowance runs out.",
  },
  {
    q: "Do yearly plans get a year of credits at once?",
    a: "No. A yearly plan is paid once a year, for about 20% less than paying monthly (Basic $163, Pro $299, Ultra $549), and its credits refill every month, exactly like a monthly plan. Unused monthly credits don't roll over; top-up packs never expire.",
  },
  {
    q: "Can I change or cancel my plan?",
    a: "Cancel whenever you like, and your plan runs to the end of the period you've paid for. You can move up to a bigger plan or a longer billing at any time. To pay less, cancel and choose again when the period ends.",
  },
  {
    q: "What happens if I run out of credits?",
    a: "Top up with a credit pack, or wait for your allowance to refill. Everything that isn't AI keeps working either way: the job board, importing jobs, drafts, tracking, and autofill from your profile and approved saved answers.",
  },
  {
    q: "Why not just use ChatGPT?",
    a: "You can, and plenty of people do. Remote Worldwide does the job-search work around the writing: it tailors your resume and cover letter to the real posting and scores them against it, fills the application form for you, keeps every application in a tracker, and runs a voice mock interview with the kind of interviewer you're likely to meet, then reports on your answers and your delivery. No copying and pasting between tabs, and nothing lost between applications.",
  },
  {
    q: "Which plans include voice mock interviews?",
    a: "Free includes a demo. Basic includes one session a month. Pro and Ultra support more practice, in sessions of 6, 15 or 25 minutes.",
  },
  {
    q: "What does Ultra add?",
    a: "Ultra adds up to ten active routines and optional automatic submission on supported sites. We recommend you directly to partner companies hiring on Remote Worldwide, a person reviews your CV once a month and sends it back within 48 hours, and your support requests go first. It also has the most credits, 400 a month. A recommendation puts you in front of a hiring team; it isn't a promise of an interview.",
  },
  {
    q: "What is the interview guarantee?",
    a: `${INTERVIEW_GUARANTEE} Claim it from your billing page.`,
  },
  {
    q: "Can I earn credits instead of buying them?",
    a: `Yes. Share your invite link. Each time someone who signed up through it subscribes, you get ${CREDITS_PER_INVITE} credits.`,
  },
  {
    q: "Is the job board still free?",
    a: (
      <>
        Always. Searching, saving and applying to{" "}
        <Link href="/jobs" className="font-bold underline decoration-secondary2 decoration-2 underline-offset-2 hover:decoration-primary">
          vetted remote roles
        </Link>{" "}
        costs nothing and needs no plan. Upgrade for personalised alerts, referrals and automation.
      </>
    ),
  },
  {
    q: "How do I get started?",
    a: (
      <>
        <Link href="/signup?via=pricing" className="font-bold underline decoration-secondary2 decoration-2 underline-offset-2 hover:decoration-primary">
          Create a free account
        </Link>
        , and you start on Free straight away. Choose a plan whenever you&apos;re ready: you pay by card on Stripe&apos;s secure
        checkout, and your credits land as soon as it goes through.
      </>
    ),
  },
];

// Used by the commented-out "What a credit buys" section below.
// const creditLabel = (credits: number, label?: string) => label ?? (credits === 0 ? "Free" : `${credits} credit${credits === 1 ? "" : "s"}`);

const HIDDEN_FEATURE = /early access/i;

/** A feature that only restates the plan's monthly credits ("200 AI credits a month"): it goes last. */
const CREDITS_FEATURE = /^\s*[\d,]+\s+(ai\s+)?credits\b/i;

/** Outcomes first, AI credits last (owner, 2026-10-26), whatever order the rows were written in. */
const cardFeatures = (plan: PricingPlan): string[] => {
  const shown = plan.features.filter((feature) => !HIDDEN_FEATURE.test(feature));
  return [...shown.filter((feature) => !CREDITS_FEATURE.test(feature)), ...shown.filter((feature) => CREDITS_FEATURE.test(feature))];
};

/**
 * One plan, after the owner's reference (2026-10-01): flat and simple. The recommended plan is
 * filled lime with ink text and no border; the rest sit on a hairline. The check chips are the
 * only brutalist detail.
 */
function PlanCard({ plan, sale }: { plan: PricingPlan; sale: PricingSale | null }) {
  const featured = plan.key === RECOMMENDED_PLAN;
  const features = cardFeatures(plan);
  const Icon = PLAN_ICONS[plan.key] ?? Sparkle;
  return (
    <HolidayCard
      snow={sale !== null}
      seed={SNOW_SEEDS[plan.key] ?? 7}
      className={cn(
        "flex flex-col rounded-[20px] p-6 text-primary",
        featured
          ? "bg-secondary border-[1.5px] border-primary shadow-[5px_5px_0_#222325] lg:-translate-y-2"
          : cn("border-[1.5px] border-primary/20", sale ? "hs-glass" : "bg-white"),
      )}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2.5 text-lg font-bold">
          <span
            className={cn(
              "grid h-9 w-9 flex-none place-content-center rounded-[10px]",
              featured ? "bg-primary text-secondary" : "border border-primary/10 bg-primary2 text-primary",
            )}>
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
          {plan.name}
        </p>
        {featured ? (
          <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-secondary">
            Recommended
          </span>
        ) : null}
      </div>

      <p className="mt-4 min-h-10 text-sm font-semibold leading-5">{OUTCOMES[plan.key]}</p>
      <PlanCardPrice plan={plan} featured={featured} sale={sale} />
      <div className="mt-5"><PlanCta planKey={plan.key} planName={plan.name} featured={featured} /></div>


      <hr className={cn("my-6 border-t", featured ? "border-primary/15" : "border-primary/10")} />

      <ul className="mb-7 flex flex-1 flex-col gap-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm leading-snug">
            <CheckChip tone={featured ? "white" : "lime"} className="mt-px" />
            <span className={featured ? "text-primary" : "text-primary/85"}>{feature}</span>
          </li>
        ))}
      </ul>

      {featured ? (
        <p className="-mt-3 mb-6 flex items-start gap-2 text-xs font-semibold leading-snug text-primary">
          <ShieldCheck className="mt-px h-4 w-4 flex-none" aria-hidden />
          <Link href="#guarantee" className="underline">See the Pro interview guarantee</Link>
        </p>
      ) : null}
    </HolidayCard>
  );
}

export default async function PricingPage() {
  const { plans, creditPacks, sale: catalogueSale } = await fetchCatalogue();
  // The holiday sale (owner, 2026-12-24) while it runs: prices, snow, the sleigh and the lights.
  const sale = runningSale(catalogueSale);
  const lastDay = sale ? saleLastDay(sale) : "";
  // For the commented-out "What a credit buys" section (import CREDIT_COSTS to restore it).
  // const costs = { free: CREDIT_COSTS.filter((c) => c.credits === 0), paid: CREDIT_COSTS.filter((c) => c.credits > 0) };

  return (
    <BillingIntervalProvider initial="month">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
        "@context":"https://schema.org","@type":"OfferCatalog",name:"Remote Worldwide monthly plans",
        itemListElement:plans.map(p=>({"@type":"Offer",name:p.name,price:p.priceCents/100,priceCurrency:p.currency,
          url:absoluteUrl("/pricing"),description:OUTCOMES[p.key]}))
      }).replace(/</g,"\\u003c")}} />
      <div className={cn("rw-public rw-pricing", sale && "relative overflow-x-clip pb-40")}>
        {sale ? (
          <>
            <FallingSnow />
            <SleighFlyby />
            <SnowDrifts />
          </>
        ) : null}
        <div className={cn(sale && "relative z-[1]")}>
        {/* Hero: flat, centred, the way the owner's reference opens (2026-10-01). */}
        <section className="relative mx-auto max-w-[920px] px-4 pt-10 pb-7 text-center md:pt-16 md:pb-10">
          {sale ? <SaleBadge lastDay={lastDay} /> : null}
          <h1 className="text-balance text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Plans for your <mark>job search</mark>
          </h1>
          {/* In the sale the badge and the sticker say it all (owner, 2026-12-24). */}
          {sale ? (
            <SaleSticker percentOff={sale.percentOff} />
          ) : (
            <p className="mx-auto mt-4 max-w-xl text-balance text-base text-primary/75 sm:text-lg">Start with a free search. Get help tailoring your resume, finding referrals or applying while you’re away.</p>
          )}
        </section>

        {/* Plans: the billing switch sits right above the cards it changes (owner, 2026-10-27). */}
        <section className="mx-auto max-w-[1180px] px-4" aria-label="Plans">
          <div className={cn("flex flex-col items-center gap-4", sale ? "mb-14" : "mb-6")}>
            <BillingToggle />
            <p className="text-center text-sm text-primary/75">Every plan includes autofill, saved answers, drafts and tracking.</p>
          </div>
          <div className={cn("grid gap-5", PLAN_GRID[plans.length] ?? "md:grid-cols-3")}>
            {[...plans]
              .sort((a, b) => cardRank(a.key) - cardRank(b.key))
              .map((plan) => (
                <PlanCard key={plan.key} plan={plan} sale={sale} />
              ))}
          </div>

          <p className="mt-5 text-center text-sm text-primary/75">
            Cancel anytime. Top-ups never expire.{" "}
            <Link className="font-semibold underline underline-offset-4" href="/jobs">Browse jobs for free</Link>
          </p>
          {sale ? (
            <p className="mt-1.5 text-center text-xs text-primary/65">
              Subscribe by {saleLastDay(sale, true)} and keep the holiday price on every renewal.
            </p>
          ) : null}
        </section>

        <section className="mx-auto max-w-[1180px] px-4 pt-6" aria-label="Plan details">
          <details className="group border-y border-primary/15">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-bold [&::-webkit-details-marker]:hidden">
              Compare all plan features
              <Plus className="size-5 group-open:rotate-45" aria-hidden />
            </summary>
            <div className="pb-6">
              <PlanComparison plans={plans} sale={sale} />
              <h3 className="mt-6 font-bold">Autofill works on</h3>
              <p className="mt-2 text-sm leading-relaxed text-primary/75">{AUTOFILL_ATS.join(", ")}</p>
            </div>
          </details>
        </section>

        <div className="mx-auto max-w-[1180px] px-4 mt-16">
        <section className="rw-guarantee rw-split" id="guarantee"><div><p className="text-secondary uppercase font-bold text-xs tracking-widest">Pro interview guarantee</p><h2 className="my-5">No interview in 60 days? <span className="text-secondary">Keep Pro free.</span></h2>
        <Link className="underline" href="/terms#pro-interview-guarantee">Read the guarantee terms →</Link></div>
        <ol className="rw-steps"><li>Use Pro for 60 days.</li><li>Send at least 50 applications with tailored resumes and track them in RemoteWorldwide.</li><li>If none leads to an interview, claim free Pro access until one does from your billing page.</li></ol></section></div>

        {/* Top-ups */}
        <section className="mx-auto max-w-[1180px] px-4 pt-24" aria-labelledby="topups-heading">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 id="topups-heading" className="text-3xl font-bold tracking-tight md:text-4xl">
                Credit top-ups
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-primary/70">
                Packs never expire and are only used after your monthly allowance runs out. A plan is always the cheaper way to buy credits.
                {sale ? ` Holiday prices until ${lastDay}.` : null}
              </p>
              <p className="mt-3 text-sm text-primary/75">Earn {CREDITS_PER_INVITE} credits for each friend who subscribes.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {creditPacks.map((pack) => {
                const salePrice = salePackCents(sale, pack.key);
                return (
                  <div
                    key={pack.key}
                    className={cn(
                      "rounded-[20px] border border-primary/10 p-5 transition-colors duration-150 hover:border-primary/30",
                      sale ? "hs-glass" : "bg-white",
                    )}>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-primary/75">
                      <Plus className="h-4 w-4" aria-hidden />
                      <span className="tabular-nums">{pack.credits}</span> credits
                    </p>
                    <p className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-bold tabular-nums">
                        {salePrice !== null ? <span className="sr-only">Now </span> : null}
                        {money(salePrice ?? pack.priceCents)}
                      </span>
                      {salePrice !== null ? (
                        <s className="text-base font-bold tabular-nums text-primary/45 decoration-2">
                          <span className="sr-only">Was </span>
                          {money(pack.priceCents)}
                        </s>
                      ) : null}
                    </p>
                    <p className="mt-1 text-xs font-medium text-primary/65 tabular-nums">
                      {perCredit(salePrice ?? pack.priceCents, pack.credits)} per credit
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Estimator */}
        <section className="mx-auto max-w-[1180px] px-4 pt-16 md:pt-20" aria-labelledby="estimate-heading">
          <div className="mb-8 max-w-[640px]">
            <h2 id="estimate-heading" className="text-3xl font-bold tracking-tight md:text-4xl">
              Which plan fits your search?
            </h2>
          </div>
          <CreditEstimator plans={plans} sale={sale} />
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-[820px] px-4 pt-16 md:pt-20" aria-labelledby="faq-heading">
          <div className="text-center">
            <h2 id="faq-heading" className="text-3xl font-bold tracking-tight md:text-4xl">
              Pricing questions
            </h2>
          </div>
          <FaqList items={FAQ} />
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-[1180px] px-4 py-24 md:py-28">
          <div className="relative overflow-hidden rounded-[28px] bg-primary px-6 py-14 text-center text-white md:px-12 md:py-20">
            {sale ? (
              <PanelLights />
            ) : (
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(225,240,115,0.1)_1px,transparent_1px)] bg-[length:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
                aria-hidden
              />
            )}
            <div className="relative">
              <h2 className="text-balance text-3xl font-bold tracking-tight md:text-5xl">
                Not ready to pick? <span className="text-secondary">Start free.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-[520px] text-white/75">
                15 credits a month, no card needed.{" "}
                {sale ? `Holiday prices on every paid plan end ${lastDay}.` : <>Upgrade when your search picks up, or don&apos;t.</>}
              </p>
              <Link
                href="/signup?via=pricing"
                className="group mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-secondary px-7 text-sm font-bold text-primary transition-colors duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
                Create a free account
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
        </div>
      </div>
    </BillingIntervalProvider>
  );
}
