import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { absoluteUrl, breadcrumbJsonLd, jsonLd } from "@/app/lib/seo";
import {
  RIVALS,
  RWW_ABOUT,
  RWW_NAME,
  checkedLabel,
  compareFaq,
  comparePath,
  rivalBySlug,
  type Rival,
} from "@/app/lib/compare/rivals";
import FaqList from "@/app/components/pricing/FaqList";
import CheckChip from "@/app/components/marketing/CheckChip";
import Eyebrow from "@/app/components/marketing/Eyebrow";
import { ToolCta } from "@/app/components/tools/ToolCta";
import { CheckedOn, CompareCtaBand, CompareTable } from "@/app/components/compare/CompareTable";

// "Remote Worldwide vs <rival>": one static page per entry in app/lib/compare/rivals.ts, where every
// fact about the rival is sourced from their own pages. Rival names are allowed under /compare only.

export const dynamicParams = false;
export function generateStaticParams() {
  return RIVALS.map((rival) => ({ slug: rival.slug }));
}

const pageTitle = (rival: Rival) => `${RWW_NAME} vs ${rival.name}: features and prices compared`;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const rival = rivalBySlug((await params).slug);
  if (!rival) return {};
  const path = comparePath(rival);
  const title = pageTitle(rival);
  return {
    // Already carries the site name, so it skips the root template rather than doubling it.
    title: { absolute: title },
    description: rival.metaDescription,
    alternates: { canonical: path },
    openGraph: { type: "website", url: absoluteUrl(path), title, description: rival.metaDescription, images: [absoluteUrl("/api/og/job")] },
    twitter: { card: "summary_large_image", title, description: rival.metaDescription, images: [absoluteUrl("/api/og/job")] },
  };
}

const H2 = "mt-4 text-balance text-[2rem] font-extrabold leading-[1.08] tracking-tight sm:text-4xl md:text-5xl";

export default async function CompareRivalPage({ params }: { params: Promise<{ slug: string }> }) {
  const rival = rivalBySlug((await params).slug);
  if (!rival) notFound();
  const faq = compareFaq(rival);
  const others = RIVALS.filter((other) => other.slug !== rival.slug);
  const checked = checkedLabel(rival.checkedOn);
  const vs = `${RWW_NAME} vs ${rival.name}`;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  };
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Compare", path: "/compare" },
    { name: vs, path: comparePath(rival) },
  ]);

  return (
    <div className="bg-[#f9f8f1] text-primary">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqLd) }} />

      {/* Hero: what each one is, in their words and ours */}
      <section className="mx-auto max-w-[1200px] px-4 pb-14 pt-8 md:pb-20 md:pt-14">
        <nav aria-label="Breadcrumb" className="mb-8 text-xs font-semibold text-primary/55">
          <Link href="/compare" className="hover:text-primary">
            Compare
          </Link>
          <span className="mx-1.5" aria-hidden>
            /
          </span>
          <span className="text-primary/80">{vs}</span>
        </nav>
        <div className="mx-auto max-w-[860px] text-center">
          <Eyebrow>Comparison</Eyebrow>
          <h1 className="isolate mt-6 text-balance text-[2.25rem] font-extrabold leading-[1.05] tracking-tight xs:text-5xl sm:text-6xl">
            {RWW_NAME}{" "}
            <span className="relative inline-block whitespace-nowrap">
              <span className="absolute inset-x-[-0.1em] bottom-[0.05em] top-[0.52em] -z-10 -rotate-1 rounded-md bg-secondary" aria-hidden />
              vs {rival.name}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-[680px] text-base leading-relaxed text-primary/75 md:text-lg">{rival.about}</p>
          <p className="mx-auto mt-3 max-w-[680px] text-base leading-relaxed text-primary/75 md:text-lg">{RWW_ABOUT}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <ToolCta href="/dashboard" openLabel="Open your dashboard">
              Start free
            </ToolCta>
            <a
              href="#side-by-side"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold underline decoration-secondary2 decoration-2 underline-offset-4 hover:decoration-primary">
              See the comparison
            </a>
          </div>
          <CheckedOn className="mt-6" date={checked} source={`Every fact about ${rival.name} comes from its own public pages.`} />
        </div>
      </section>

      {/* The table */}
      <section id="side-by-side" className="mx-auto max-w-[1100px] scroll-mt-24 px-4" aria-labelledby="table-heading">
        <div className="mb-10 text-center">
          <Eyebrow>Side by side</Eyebrow>
          <h2 id="table-heading" className={H2}>
            Feature by feature.
          </h2>
        </div>
        <CompareTable rival={rival} />
        <p className="mt-4 text-xs leading-relaxed text-primary/60">
          Prices in US dollars as each site shows them, before any tax. A dash means we could not find it on {rival.name}&apos;s public pages on {checked}.
          Plans change, so check {rival.domain} before you buy.
        </p>
      </section>

      {/* Where they are strong */}
      <section className="mx-auto max-w-[1100px] px-4 pt-24 md:pt-28" aria-labelledby="strengths-heading">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div className="lg:sticky lg:top-[97px] lg:self-start">
            <Eyebrow>Fair is fair</Eyebrow>
            <h2 id="strengths-heading" className={H2}>
              Where {rival.name} is strong.
            </h2>
            <p className="mt-4 max-w-[420px] text-base leading-relaxed text-primary/70">
              From {rival.name}&apos;s own pages. If one of these matters most to you, {rival.name} may be the better pick.
            </p>
          </div>
          <ul className="rounded-[22px] border border-primary/10 bg-white px-5 sm:px-7">
            {rival.strengths.map((strength) => (
              <li key={strength} className="flex gap-4 border-t border-primary/10 py-5 first:border-t-0">
                <CheckChip className="mt-0.5" />
                <p className="text-sm leading-relaxed text-primary/80 md:text-base">{strength}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Who should pick which */}
      <section className="mx-auto max-w-[1100px] px-4 pt-24 md:pt-28" aria-labelledby="pick-heading">
        <div className="mx-auto mb-10 max-w-[680px] text-center">
          <Eyebrow>Who should pick which</Eyebrow>
          <h2 id="pick-heading" className={H2}>
            Pick the one that fits your search.
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-[22px] border border-primary/10 bg-white p-6 sm:p-8">
            <h3 className="text-xl font-extrabold">Pick {rival.name} if you</h3>
            <ul className="mt-5 flex flex-col gap-3.5">
              {rival.pickRival.map((line) => (
                <li key={line} className="flex items-start gap-3 text-sm leading-relaxed text-primary/80 md:text-base">
                  <ArrowRight className="mt-1 h-4 w-4 flex-none text-primary/40" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col rounded-[22px] bg-secondary p-6 br-bold sm:p-8">
            <h3 className="text-xl font-extrabold">Pick {RWW_NAME} if you</h3>
            <ul className="mt-5 flex flex-1 flex-col gap-3.5">
              {rival.pickUs.map((line) => (
                <li key={line} className="flex items-start gap-3 text-sm leading-relaxed text-primary md:text-base">
                  <CheckChip tone="white" size="sm" className="mt-1" />
                  {line}
                </li>
              ))}
            </ul>
            <ToolCta href="/dashboard" openLabel="Open your dashboard" className="mt-7 self-start">
              Start free
            </ToolCta>
          </div>
        </div>
      </section>

      {/* Questions */}
      <section className="mx-auto max-w-[820px] px-4 pt-24 md:pt-28" aria-labelledby="faq-heading">
        <div className="text-center">
          <Eyebrow>FAQ</Eyebrow>
          <h2 id="faq-heading" className={H2}>
            {vs}, answered.
          </h2>
        </div>
        <FaqList items={faq} />
      </section>

      {/* The other comparisons */}
      <section className="mx-auto max-w-[1100px] px-4 pt-24 md:pt-28" aria-labelledby="more-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>More comparisons</Eyebrow>
            <h2 id="more-heading" className="mt-4 text-balance text-[1.75rem] font-extrabold leading-[1.1] tracking-tight md:text-4xl">
              Weighing up others too?
            </h2>
          </div>
          <Link
            href="/compare"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold underline decoration-secondary2 decoration-2 underline-offset-4 hover:decoration-primary">
            All comparisons
          </Link>
        </div>
        <ul className="mt-8 grid gap-3 sm:grid-cols-3">
          {others.map((other) => (
            <li key={other.slug}>
              <Link
                href={comparePath(other)}
                className="group flex h-full flex-col rounded-[20px] bg-white p-6 br-plain-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span className="text-lg font-extrabold">
                  {RWW_NAME} vs {other.name}
                </span>
                <span className="mt-1.5 flex-1 text-sm leading-relaxed text-primary/70">
                  Pick {other.name} if {other.bestFor}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold">
                  See the comparison
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CompareCtaBand heading={`Try ${RWW_NAME} free.`} />
    </div>
  );
}
