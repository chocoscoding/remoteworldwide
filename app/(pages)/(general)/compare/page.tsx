import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { absoluteUrl, breadcrumbJsonLd, jsonLd } from "@/app/lib/seo";
import { HUB_FAQ, RIVALS, RWW_BEST_FOR, RWW_NAME, checkedLabel, comparePath, lastChecked } from "@/app/lib/compare/rivals";
import FaqList from "@/app/components/pricing/FaqList";
import CheckChip from "@/app/components/marketing/CheckChip";
import Eyebrow from "@/app/components/marketing/Eyebrow";
import { ToolCta } from "@/app/components/tools/ToolCta";
import { CheckedOn, CompareCtaBand, CompareMatrix } from "@/app/components/compare/CompareTable";

// The comparisons' front door: one card per rival in app/lib/compare/rivals.ts, an at-a-glance
// table, who should pick which, and questions. Rival names are allowed under /compare only; the
// footer's link to this page just says "Compare".

const names = RIVALS.map((rival) => rival.name);
const nameList = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const TITLE = `Compare ${RWW_NAME} with ${nameList}`;
const DESCRIPTION = `How ${RWW_NAME} compares with ${nameList} on price, free plans, match scoring, tailored resumes, job listings, tracking, interview practice and browser extensions, from each tool's own pages.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/compare" },
  openGraph: { type: "website", url: absoluteUrl("/compare"), title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
};

const itemList = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: `${RWW_NAME} comparisons`,
  itemListElement: RIVALS.map((rival, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: `${RWW_NAME} vs ${rival.name}`,
    url: absoluteUrl(comparePath(rival)),
  })),
};

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: HUB_FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
};

const H2 = "mt-4 text-balance text-[2rem] font-extrabold leading-[1.08] tracking-tight sm:text-4xl md:text-5xl";

export default function CompareHubPage() {
  return (
    <div className="bg-[#f9f8f1] text-primary">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([{ name: "Compare", path: "/compare" }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqLd) }} />

      <section className="mx-auto max-w-[1200px] px-4 pb-14 pt-10 md:pb-20 md:pt-16">
        <div className="mx-auto max-w-[820px] text-center">
          <Eyebrow>Compare</Eyebrow>
          <h1 className="isolate mt-6 text-balance text-[2.25rem] font-extrabold leading-[1.05] tracking-tight xs:text-5xl sm:text-6xl">
            How {RWW_NAME}{" "}
            <span className="relative inline-block whitespace-nowrap">
              <span className="absolute inset-x-[-0.1em] bottom-[0.05em] top-[0.52em] -z-10 -rotate-1 rounded-md bg-secondary" aria-hidden />
              compares.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-[620px] text-base leading-relaxed text-primary/70 md:text-lg">
            Side by side with other job-search tools, from each tool&apos;s own public pages. Where they are stronger, we say so.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <ToolCta href="/dashboard" openLabel="Open your dashboard">
              Start free
            </ToolCta>
          </div>
          <CheckedOn className="mt-6" prefix="Last checked on" date={checkedLabel(lastChecked())} source="Each comparison shows its own date." />
        </div>
      </section>

      {/* One card per comparison */}
      <section className="mx-auto max-w-[1100px] px-4" aria-label="Comparisons">
        <ul className="grid gap-4 sm:grid-cols-2">
          {RIVALS.map((rival) => (
            <li key={rival.slug}>
              <Link
                href={comparePath(rival)}
                className="group flex h-full flex-col rounded-[22px] bg-white p-6 br-plain-press sm:p-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <h2 className="text-2xl font-extrabold tracking-tight">
                  {RWW_NAME} vs {rival.name}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-primary/70">{rival.about}</p>
                <span className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    See the comparison
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                  <span className="text-xs font-medium text-primary/55">Checked on {checkedLabel(rival.checkedOn)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* At a glance */}
      <section className="mx-auto max-w-[1100px] px-4 pt-24 md:pt-28" aria-labelledby="glance-heading">
        <div className="mb-10 text-center">
          <Eyebrow>At a glance</Eyebrow>
          <h2 id="glance-heading" className={H2}>
            Everyone, side by side.
          </h2>
        </div>
        <CompareMatrix rivals={RIVALS} />
        <p className="mt-4 text-xs leading-relaxed text-primary/60">
          Prices in US dollars as each site shows them, before any tax. A dash means we could not find it on that tool&apos;s public pages. Each
          comparison explains every row in words, with the date it was checked.
        </p>
      </section>

      {/* Who should pick which */}
      <section className="mx-auto max-w-[900px] px-4 pt-24 md:pt-28" aria-labelledby="pick-heading">
        <div className="mb-10 text-center">
          <Eyebrow>Who should pick which</Eyebrow>
          <h2 id="pick-heading" className={H2}>
            Pick the one that fits your search.
          </h2>
        </div>
        <ul className="rounded-[22px] border border-primary/10 bg-white px-5 sm:px-7">
          {RIVALS.map((rival) => (
            <li key={rival.slug} className="flex flex-col gap-2 border-t border-primary/10 py-5 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <p className="text-sm leading-relaxed text-primary/80 md:text-base">
                <span className="font-extrabold text-primary">{rival.name}</span> if {rival.bestFor}
              </p>
              <Link
                href={comparePath(rival)}
                className="inline-flex min-h-[44px] flex-none items-center gap-1.5 text-sm font-bold underline decoration-secondary2 decoration-2 underline-offset-4 hover:decoration-primary">
                vs {rival.name}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-5 rounded-[22px] bg-secondary p-6 br-bold sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <p className="flex items-start gap-3 text-sm leading-relaxed text-primary md:text-base">
            <CheckChip tone="white" className="mt-0.5" />
            <span>
              <span className="font-extrabold">{RWW_NAME}</span> if {RWW_BEST_FOR}
            </span>
          </p>
          <ToolCta href="/dashboard" openLabel="Open your dashboard" className="flex-none self-start sm:self-center">
            Start free
          </ToolCta>
        </div>
      </section>

      {/* Questions */}
      <section className="mx-auto max-w-[820px] px-4 pt-24 md:pt-28" aria-labelledby="faq-heading">
        <div className="text-center">
          <Eyebrow>FAQ</Eyebrow>
          <h2 id="faq-heading" className={H2}>
            Comparisons, answered.
          </h2>
        </div>
        <FaqList items={HUB_FAQ} />
      </section>

      <CompareCtaBand heading={`Try ${RWW_NAME} free.`} />
    </div>
  );
}
