import FeatureTerms from "@/app/components/tools/FeatureTerms";
import { absoluteUrl, breadcrumbJsonLd, jsonLd } from "@/app/lib/seo";
import Link from "next/link";
import Image from "next/image";
import Examples from "./Examples";
import SearchDemo from "./SearchDemo";
import { ArrowUpRight } from "lucide-react";

const title = "RemoteWorldwide MCP for job search and applications";
const description =
  "Connect your AI assistant to search remote jobs, check hiring history, prepare applications and track replies with RemoteWorldwide MCP.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/mcp" },
  openGraph: { type: "website", title, description, url: absoluteUrl("/mcp") },
  twitter: { card: "summary", title, description },
};
const examples = [
  [
    "01",
    "Search across borders",
    "Find product roles open to people in Portugal. Only include employers with a hiring score of at least 80.",
  ],
  ["02", "Prepare an application", "Use my design CV and confirmed project work to draft a cover letter. Show me the changes."],
  ["03", "Plan the next conversation", "Which applications need a follow-up this week? Help me practise for my next interview."],
];
export default function MCP() {
  return (
    <main className="rw-public">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([{ name: "MCP", path: "/mcp" }])) }}
      />
      <div className="rw-wrap py-14 md:py-24">
        <section className="rw-split">
          <div>
            <p className="rw-pill max-w-full flex-wrap !gap-x-3 !gap-y-2">
              <span className="rw-assistants !gap-0">
                {Object.entries({
                  "claude-color": "Claude",
                  openai: "ChatGPT",
                  grok: "Grok",
                  hermesagent: "Hermes",
                  "gemini-color": "Gemini CLI",
                  cursor: "Cursor",
                  githubcopilot: "GitHub Copilot",
                  opencode: "OpenCode",
                }).map(([icon, name]) => (
                  <Image
                    key={icon}
                    alt={name}
                    title={name}
                    className="size-[25px] -ml-1 first:ml-0 hover:z-10 motion-safe:hover:-translate-y-1 transition-transform"
                    width={25}
                    height={25}
                    unoptimized
                    src={"/icons/assistants/" + icon + ".svg"}
                  />
                ))}
              </span>
              RemoteWorldwide MCP
            </p>
            <h1 className="mt-6 !text-[clamp(36px,4.4vw,64px)]">
              Take your job search into your <mark>AI assistant.</mark>
            </h1>
            <p className="my-6 max-w-lg text-lg">
              Connect your RemoteWorldwide profile, saved jobs and tracker. Pick up where you left off in any compatible
              assistant.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/mcp/connect" className="rw-btn">
                Set up a connection <ArrowUpRight size={18} />
              </Link>
              <a className="rw-btn !bg-white" href="#connect">
                How it works
              </a>
            </div>
            <FeatureTerms />
          </div>
          <SearchDemo prompt={examples[0][2]} />
        </section>
        <h2 className="mt-16 mb-7">Try asking your assistant</h2>
        <Examples prompts={examples} />
      </div>
      <section id="connect" className="bg-white border-t border-primary py-16 scroll-mt-16">
        <div className="rw-wrap rw-split">
          <div>
            <h2 className="mb-6">Connect in three steps</h2>
            <ol className="rw-steps">
              <li>
                Sign in to{" "}
                <Link href="/mcp/connect" className="underline">
                  your MCP dashboard
                </Link>{" "}
                and copy the server address.
              </li>
              <li>
                Add a remote MCP server using Streamable HTTP and OAuth in a compatible assistant. Paste the address and connect.
              </li>
              <li>Check the callback address and approve only the permissions you need.</li>
            </ol>
          </div>
          <div>
            <div className="rounded-2xl bg-primary text-white p-8">
              <small className="uppercase tracking-widest font-bold">Your MCP dashboard</small>
              <p className="mt-4">Search and view your tracker free. Basic adds document creation. Pro adds referrals, shared projects and application approvals. Ultra can submit for you on supported sites.</p>
              <Link href="/mcp/connect" className="rw-btn mt-6">
                Manage connections ↗
              </Link>
            </div>
            <p className="text-sm mt-4">
              Availability depends on your assistant and workspace. Your email app or assistant handles delivery of outreach
              drafts.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
