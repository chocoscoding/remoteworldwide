import { isDiscovery } from "@/app/lib/tools/discovery";
import DiscoveryPanel from "@/app/components/tools/DiscoveryPanel";
import FeatureTerms from "@/app/components/tools/FeatureTerms";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { absoluteUrl, breadcrumbJsonLd, jsonLd, ORGANIZATION_ID } from "@/app/lib/seo";
import { TOOLS, toolBySlug, toolPath, type Tool } from "@/app/lib/tools/catalogue";
import FaqList from "@/app/components/pricing/FaqList";
import ToolVisual from "@/app/components/tools/ToolVisual";
import MatchExample from "@/app/components/tools/MatchExample";
import PreviewScoreForm from "@/app/components/tools/PreviewScoreForm";
import { ToolCta, SignedInToolLink } from "@/app/components/tools/ToolCta";

export const dynamicParams = false;
export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  if (!tool) return {};
  const url = absoluteUrl(toolPath(tool));
  return {
    // Already carries the site name, so it skips the root template rather than doubling it.
    title: { absolute: tool.metaTitle },
    description: tool.metaDescription,
    keywords: tool.keywords,
    alternates: { canonical: toolPath(tool) },
    openGraph: { type: "website", url, title: tool.metaTitle, description: tool.metaDescription, images: [absoluteUrl("/api/og/job")] },
    twitter: { card: "summary_large_image", title: tool.metaTitle, description: tool.metaDescription, images: [absoluteUrl("/api/og/job")] },
  };
}

/** What the tool is, for search engines: an app in the browser, free to start. */
function softwareJsonLd(tool: Tool) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${tool.name} by Remote Worldwide`,
    url: absoluteUrl(toolPath(tool)),
    description: tool.metaDescription,
    applicationCategory: "BusinessApplication",
    operatingSystem: tool.key === "autofill" || tool.key === "extension" ? "Chrome" : "Web browser",
    ...(!isDiscovery(tool.key) && { offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: tool.priceNote } }),
    provider: { "@id": ORGANIZATION_ID },
  };
}

function faqJsonLd(tool: Tool) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: tool.faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  };
}

const H2 = "text-balance text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl md:text-4xl";

function ToolAction({ tool }: { tool: Tool }) {
  if (tool.dashboardHref === "#try-tool") return <a className="rw-btn" href="#try-tool">{tool.action}<ArrowRight size={16}/></a>;
  if (tool.key === "extension" || tool.key === "autofill") {
    return (
      <a
        href={tool.dashboardHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white br-plain-press focus-visible:outline-offset-4">
        {tool.action}
        <ArrowUpRight className="size-4" aria-hidden />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <ToolCta href={tool.dashboardHref} openLabel={tool.openLabel}>
      {tool.action}
    </ToolCta>
  );
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const tool = toolBySlug((await params).slug);
  if (!tool) notFound();
  const related = tool.related.map((key) => TOOLS.find((t) => t.key === key)).filter((t): t is Tool => Boolean(t));
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Features", path: "/tools" },
    { name: tool.name, path: toolPath(tool) },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(softwareJsonLd(tool)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd(tool)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />
      <div className={isDiscovery(tool.key)?"bg-white text-primary":"bg-[#f9f8f1] text-primary"}>
        {/* Hero: the promise */}
        <section className={tool.key==="ats"?"rw-ats":"mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-7 px-4 py-8 md:py-16 lg:grid-cols-2 lg:gap-14"}>
          <div id="join" className="min-w-0 scroll-mt-28">
            <nav aria-label="Breadcrumb" className="mb-5 text-xs font-semibold text-primary/55">
              <Link href="/tools" className="hover:text-primary">
                Features
              </Link>
              <span className="mx-1.5" aria-hidden>
                /
              </span>
              <span className="text-primary/80">{tool.name}</span>
            </nav>
            <h1 className="isolate text-balance text-[clamp(2rem,9vw,2.25rem)] font-extrabold leading-[1.05] tracking-tight sm:text-[3rem] xl:text-[3.125rem]">
              {tool.h1.before}{" "}
              <span className="relative inline-block max-w-full">
                <span className="absolute inset-x-[-0.1em] bottom-[0.05em] top-[0.52em] -z-10 -rotate-1 rounded-md bg-secondary" aria-hidden />
                {tool.h1.mark}
              </span>
              {tool.h1.after ? ` ${tool.h1.after}` : null}
            </h1>
            <p className="mt-5 max-w-[540px] text-base leading-relaxed text-primary/70 md:text-lg">{tool.intro}</p>
            {tool.key === "ats" ? (
              <SignedInToolLink href={tool.dashboardHref} label={tool.openLabel} />
            ) : (
              <div className="mt-7">
                <ToolAction tool={tool} />
                <FeatureTerms />
              </div>
            )}
          </div>
          {isDiscovery(tool.key) ? <DiscoveryPanel kind={tool.key}/> : tool.key === "ats" ? <PreviewScoreForm fixHref={tool.dashboardHref} /> : <div className="rounded-[28px] border-[1.5px] border-primary shadow-[5px_5px_0_#222325]"><ToolVisual tool={tool.key} /></div>}
        </section>

        {tool.key==="ats"&&<section className="mx-auto max-w-[1024px] px-5 mb-16"><div className="rw-featured"><MatchExample/><div><h2 className="text-3xl font-extrabold">What to fix first</h2><p className="mt-4">Check the top gaps against your experience. If you have worked in the employer’s industry, name a specific project and explain your contribution.</p></div></div></section>}
        <section className="bg-white" aria-labelledby="how-heading">
          <div className="mx-auto max-w-[1200px] px-4 py-12 md:py-20">
            <h2 id="how-heading" className={H2}>How it works</h2>
            <ol className="mt-7 grid gap-7 md:grid-cols-3 md:gap-12">
              {tool.steps.map((step, i) => (
                <li key={step.title}>
                  <h3 className="flex items-baseline gap-3 text-lg font-bold tracking-tight">
                    <span className="border-b-4 border-secondary text-sm tabular-nums" aria-hidden>0{i + 1}</span>
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-primary/75">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={isDiscovery(tool.key)?"mx-auto max-w-[1200px] rounded-3xl bg-[#f9f8f1] p-6 sm:p-10 mb-12":"mx-auto max-w-[1200px] px-4 py-12 md:py-20"} aria-labelledby="features-heading">
          <h2 id="features-heading" className={H2}>{tool.featuresHeading}</h2>
          {tool.key === "ats" && (
            <p className="mt-4 max-w-[650px] text-primary/75">
              This is our assessment of how your resume matches the posting. Employers may score it differently.
            </p>
          )}
          <ul className="mt-7 grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {tool.features.map((feature) => (
              <li key={feature.title} className="border-t border-primary/15 pt-4">
                <h3 className="text-lg font-bold tracking-tight">{feature.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-primary/75">{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-[1200px] px-4" aria-labelledby="cost-heading">
          <div className={"flex flex-col items-start gap-6 rounded-3xl p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between "+(isDiscovery(tool.key)?"border border-primary/20":"bg-secondary")}>
            <div className="max-w-[640px]">
              <h2 id="cost-heading" className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">{tool.cost.heading}</h2>
              <p className="mt-3 leading-relaxed text-primary/80">{tool.cost.body}</p>
              <Link className="mt-3 inline-flex items-center gap-2 py-2 text-sm font-bold underline underline-offset-4" href="/pricing">
                Compare plans <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ToolAction tool={tool} />
          </div>
        </section>

        <section className="mx-auto max-w-[820px] px-4 py-14 md:py-20" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className={H2}>Frequently asked questions</h2>
          <FaqList items={tool.faq} />
        </section>

        <nav className="mx-auto max-w-[1200px] px-4 pb-16" aria-label="Related tools">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-primary/15 pt-8">
            <h2 className="text-xl font-bold">Related tools</h2>
            <Link href="/tools" className="py-2 text-sm font-semibold underline underline-offset-4">All features</Link>
          </div>
          <ul className="mt-4 grid gap-x-8 sm:grid-cols-3">
            {related.map((other) => (
              <li key={other.key}>
                <Link href={toolPath(other)} className="flex items-center justify-between gap-3 py-3 font-semibold hover:underline">
                  {other.name} <ArrowRight className="size-4 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
