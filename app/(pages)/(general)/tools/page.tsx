import type { Metadata } from "next";
import Link from "next/link";
import MatchExample from "@/app/components/tools/MatchExample";
import {
  Bot,
  Users,
  Send,
  Clock,
  Search,
  Columns2,
  Github,
  Gauge,
  ScanSearch,
  TrendingUp,
  BadgeCheck,
  Globe,
  FileCheck,
  Bell,
  Plug,
  FileText,
  Mail,
  Zap,
  Puzzle,
  Mic,
  ListChecks,
  ArrowUpRight,
} from "lucide-react";
import { absoluteUrl, breadcrumbJsonLd, jsonLd } from "@/app/lib/seo";
import { TOOLS, toolPath } from "@/app/lib/tools/catalogue";
import { ToolCta } from "@/app/components/tools/ToolCta";

const TITLE = "Features: AI tools for your remote job search | Remote Worldwide";
const DESCRIPTION =
  "Every step of the remote job search, with AI backup: tailor your resume, check it against the ATS, write the cover letter, autofill the form, rehearse the interview and track it all.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/tools" },
  openGraph: {
    type: "website",
    url: absoluteUrl("/tools"),
    title: TITLE,
    description: DESCRIPTION,
    images: [absoluteUrl("/api/og/job")],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
};

const directory = [
  ...TOOLS,
  { key: "sprint", name: "Free 7-day job sprint", card: "Work through a guided week of applications.", slug: "sprint" },
  { key: "mcp", name: "RemoteWorldwide MCP", card: "Connect your AI assistant to your job search.", slug: "mcp" },
];
const pathFor = (tool: (typeof directory)[number]) =>
  tool.key === "mcp" ? "/mcp" : tool.key === "sprint" ? "/sprint" : toolPath(tool);

const itemList = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Remote Worldwide features",
  itemListElement: directory.map((tool, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: tool.name,
    url: absoluteUrl(pathFor(tool)),
  })),
};

export default function ToolsPage() {
  return (
    <div className="rw-public">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([{ name: "Features", path: "/tools" }])) }}
      />

      <main className="mx-auto max-w-[1280px] px-5 py-12 md:py-20">
        <header className="text-center">
          <small className="rw-kicker">Features</small>
          <h1>
            Tools for your <mark>job search</mark>
          </h1>
          <p className="my-6 mx-auto max-w-lg text-lg">
            Use one profile to prepare applications, track replies and practise for interviews.
          </p>
          <div className="flex flex-wrap gap-4 justify-center items-center">
            <ToolCta href="/dashboard" openLabel="Open your dashboard">
              Start free
            </ToolCta>
            <Link href="/pricing" className="rw-btn !bg-white">
              Compare plans
            </Link>
          </div>
        </header>
        <section className="rw-featured">
          <div>
            <span className="rw-pill !bg-secondary !text-xs uppercase">Start here</span>
            <h2 className="my-5">ATS resume checker</h2>
            <p>See which job requirements your resume covers before you send it.</p>
            <ul className="my-6 space-y-2 text-sm font-semibold">
              <li>✓ A score for that exact posting</li>
              <li>✓ Requirements checked against your experience</li>
              <li>✓ Gaps to work on first</li>
            </ul>
            <Link className="rw-btn" href="/tools/ats-resume-checker">
              Check my resume →
            </Link>
          </div>
          <MatchExample />
        </section>
        <ul className="rw-toolgrid">
          {directory
            .filter((t) => t.key !== "ats")
            .map((t) => {
              const Icon =
                (
                  {
                    agent: Bot,
                    referrals: Users,
                    apply: Send,
                    autopilot: Clock,
                    research: Search,
                    compare: Columns2,
                    github: Github,
                    score: Gauge,
                    ghost: ScanSearch,
                    momentum: TrendingUp,
                    proof: BadgeCheck,
                    geography: Globe,
                    integrity: FileCheck,
                    watchlist: Bell,
                    mcp: Plug,
                    sprint: Clock,
                    resume: FileText,
                    cover: Mail,
                    autofill: Zap,
                    extension: Puzzle,
                    interview: Mic,
                    tracker: ListChecks,
                  } as Record<string, typeof FileText>
                )[t.key] || FileText;
              return (
                <li key={t.key}>
                  <Link href={pathFor(t)}>
                    <Icon />
                    <div className="flex-1">
                      <h2>{t.name}</h2>
                      <p>{t.card}</p>
                    </div>
                    <ArrowUpRight size={18} />
                  </Link>
                </li>
              );
            })}
        </ul>

        <section className="rw-dark mt-10 rounded-3xl !p-6 sm:!p-10 lg:!p-12 flex flex-wrap items-center justify-between gap-5">
          <h2 className="!mb-0">One profile. Every tool.</h2>
          <div className="flex items-center flex-wrap gap-6">
            <Link href="/land-this-role" className="underline underline-offset-4 font-bold">
              How to land a role
            </Link>
            <Link className="rw-btn" href="/jobs">
              Browse jobs →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
