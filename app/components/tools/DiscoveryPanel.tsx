"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, ArrowLeft, Copy, LoaderCircle, Sparkles } from "lucide-react";
import type { DiscoveryKey } from "@/app/lib/tools/discovery";
import { ToolCta } from "./ToolCta";
import PreviewScoreForm from "./PreviewScoreForm";
import type { Listing } from "./ListingSelect";
import type { Report } from "../main/HiringProfile";
import { signupWithNext, loginWithNext } from "@/app/lib/next-url";
import { useFeatureAccess } from "@/app/lib/settings/useFeatureAccess";
import { useSession } from "next-auth/react";
import { countryName } from "@/app/lib/jobs/locationChoice";

const input =
  "mt-1 block min-h-11 w-full min-w-0 rounded-xl bg-white border border-primary/25 px-3 py-2 text-base font-medium focus-visible:outline-2 focus-visible:outline-primary";
const item =
  "flex w-full items-center justify-between gap-3 rounded-xl bg-white p-3 text-left font-semibold border border-primary/15 hover:border-primary hover:shadow-[2px_2px_0_#222325]";
const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const names: Record<DiscoveryKey, string> = {
  agent: "Choose a starting point",
  referrals: "Draft a referral request",
  apply: "Start with a role",
  autopilot: "Plan a routine",
  research: "Company activity",
  github: "Find your contributions",
  compare: "Build a shortlist",
  score: "Find a company profile",
  watchlist: "Follow a company",
  ghost: "Look for reposts",
  integrity: "Find listing edits",
  proof: "Check confirmed hires",
  geography: "Hiring by country",
  momentum: "Compare openings",
};
type Company = { id: string; slug: string; name: string };
async function getData<T>(path: string, options?: RequestInit): Promise<T> {
  const result = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(14000), ...options });
  if (!result.ok) throw Error();
  return (await result.json()).data;
}

function Watch({ company }: { company: Company }) {
  const { status } = useSession();
  const [active, setActive] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/api/hiring/" + company.id + "/watch";
  async function change() {
    setBusy(true);
    setError("");
    try {
      setActive(
        await getData<boolean>(
          path,
          active === undefined
            ? {}
            : { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ watch: !active }) },
        ),
      );
    } catch {
      setError("Could not update the watchlist. Sign in and try again.");
    } finally {
      setBusy(false);
    }
  }
  if (status === "loading") return <p>Checking your account…</p>;
  if (status !== "authenticated")
    return (
      <Link className="rw-btn" href={loginWithNext("/companies/" + company.slug, "discovery")}>
        Sign in to watch {company.name}
      </Link>
    );
  return (
    <>
      <button type="button" className="rw-btn" disabled={busy} onClick={change}>
        {busy ? "Checking…" : active === undefined ? "Check watch status" : active ? "Stop watching" : "Watch score"}
      </button>
      <p role="status">
        {error || (active === undefined ? "" : active ? "You’re watching this company." : "You’re not watching this company.")}
      </p>
    </>
  );
}

function RecordView({ kind, report: r }: { kind: DiscoveryKey; report: Report }) {
  if (r.locked) return <Link className="underline" href="/pricing">Unlock hiring reports with Pro</Link>;
  if (kind === "proof")
    return (
      <>
        <b className="text-3xl">{r.hires90}</b>
        <p>Confirmed hires in the last 90 days</p>
        <p>
          {r.lastHire
            ? "Latest confirmed hire · " + date(r.lastHire)
            : "No confirmed hire on record. Actual hiring may be higher."}
        </p>
      </>
    );
  if (kind === "geography")
    return (
      <>
        {r.countries.length ? (
          r.countries.map((c) => (
            <p className={item} key={c.country}>
              {countryName(c.country) || c.country}
              <b>{c.count} hires</b>
            </p>
          ))
        ) : (
          <p>No country has reached the public threshold of three confirmed hires on record.</p>
        )}
      </>
    );
  if (kind === "ghost")
    return (
      <>
        {r.repeats.length ? (
          r.repeats.map((x) => (
            <div key={x.jobIds[0]} className="rounded-xl bg-white p-3">
              <strong>{x.title || "Repeated listing"}</strong>
              <p>
                First seen {date(x.firstSeen)} · {x.reposts} possible {x.reposts === 1 ? "repost" : "reposts"}
              </p>
            </div>
          ))
        ) : (
          <p>No repeat listings recorded. Confirm the vacancy directly with the employer.</p>
        )}
      </>
    );
  if (kind === "integrity")
    return (
      <>
        {r.changes.length ? (
          r.changes.map((x, i) => (
            <details key={i} className="rounded-xl bg-white p-3 break-words">
              <summary className="cursor-pointer font-bold">
                {x.title} · {date(x.at)}
              </summary>
              {x.fields.map((k) => (
                <p key={k}>
                  {k} · {JSON.stringify(x.before?.[k] ?? "Unknown")} → {JSON.stringify(x.after?.[k] ?? "Unknown")}
                </p>
              ))}
            </details>
          ))
        ) : (
          <p>No listing changes recorded for this company yet.</p>
        )}
      </>
    );
  const { last30, previous30, teams } = r.momentum;
  return (
    <>
      <p className="font-bold">New openings</p>
      {[last30, previous30].map((count, i) => (
        <div key={i}>
          <div className="flex justify-between">
            <span>{i ? "Previous 30 days" : "Last 30 days"}</span>
            <b>{count}</b>
          </div>
          <div className="mt-1 h-3 rounded-full bg-primary/10">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: (100 * count) / Math.max(last30, previous30, 1) + "%" }}
            />
          </div>
        </div>
      ))}
      {teams?.map((t) => (
        <p key={t.team}>
          {t.team} · {t.last30} openings, previously {t.previous30}
        </p>
      ))}
      <p className="text-xs">Coverage may be partial. Openings count advertised roles.</p>
    </>
  );
}

function Finder({ kind }: { kind: DiscoveryKey }) {
  const [records, setRecords] = useState<Company[]>([]);
  const [company, select] = useState<Company>();
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const term = String(new FormData(e.currentTarget).get("company")).trim();
    if (!term) return setError("Enter a company name.");
    setBusy(true);
    setError("");
    setRecords([]);
    try {
      const data = await getData<Company[]>("/api/companies?page=1&find=" + encodeURIComponent(term));
      if (!data.length) setError("No matching companies. Try a shorter name.");
      setRecords(data);
    } catch {
      setError("Company search is unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function open(c: Company) {
    setBusy(true);
    setError("");
    try {
      if (kind !== "watchlist") setReport(await getData<Report>("/api/hiring/" + c.id));
      select(c);
    } catch {
      setError("We couldn’t load this record. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const profile = (c: Company) => "/companies/" + encodeURIComponent(c.slug);
  return (
    <>
      <form hidden={!!company} onSubmit={search}>
        <label className="font-bold">
          Company name
          <input
            className={input}
            type="search"
            placeholder="Search employers"
            name="company"
            required
            maxLength={90}
            onChange={() => {
              setRecords([]);
              setError("");
            }}
            disabled={busy}
          />
        </label>
        <button className="rw-btn mt-4 w-full" disabled={busy}>
          {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Search size={17} />} Search companies
        </button>
      </form>
      <p role="status">{error || (!company && records.length ? records.length + " results on this page" : "")}</p>
      {company ? (
        <>
          <button
            className="flex items-center gap-2 underline"
            onClick={() => {
              select(undefined);
              setReport(undefined);
            }}
          >
            <ArrowLeft size={15} /> Back to results
          </button>
          <h3 className="text-xl font-bold">{company.name}</h3>
          <div className="max-h-80 overflow-y-auto space-y-3 p-1">
            {kind === "watchlist" ? <Watch company={company} /> : report && <RecordView report={report} kind={kind} />}
          </div>
          <Link href={profile(company)} className={item}>
            View company profile <ArrowUpRight size={16} />
          </Link>
        </>
      ) : (
        <div className="max-h-64 overflow-y-auto space-y-2">
          {records.map((c) =>
            kind === "score" ? (
              <Link key={c.id} className={item} href={profile(c)}>
                {c.name}
                <ArrowUpRight size={16} />
              </Link>
            ) : (
              <button key={c.id} disabled={busy} className={item} onClick={() => open(c)}>
                {c.name}
                <ArrowUpRight size={16} />
              </button>
            ),
          )}
        </div>
      )}
      {!company && !records.length && (
        <Link className="inline-block underline" href="/companies">
          Browse all companies
        </Link>
      )}
    </>
  );
}

function Draft({ initial, label }: { initial: string; label: string }) {
  const [text, setText] = useState(initial);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-3">
      <label className="font-bold">
        {label}
        <textarea
          rows={4}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setMessage("");
          }}
          className={input}
        />
      </label>
      <button
        className="rw-btn"
        disabled={!text.trim()}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setMessage("Copied");
          } catch {
            setMessage("Select the text above to copy it.");
          }
        }}
      >
        <Copy size={16} /> Copy text
      </button>{" "}
      <span role="status">{message}</span>
    </div>
  );
}
function Referral() {
  const [draft, setDraft] = useState("");
  return (
    <>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          setDraft(
            "Hi, I’m interested in the " +
              d.get("role") +
              " role at " +
              d.get("employer") +
              ". " +
              d.get("work") +
              " Would you feel comfortable introducing me to someone on the team? I’d be happy to share a short resume and the job link. Thank you!",
          );
        }}
      >
        <label className="block font-bold">
          Company
          <input name="employer" className={input} required maxLength={90} />
        </label>
        <label className="block font-bold">
          Job title
          <input name="role" className={input} required maxLength={100} />
        </label>
        <label className="block font-bold">
          One relevant achievement
          <input name="work" className={input} placeholder="I built…" required maxLength={300} />
        </label>
        <button className="rw-btn w-full">Draft my request</button>
      </form>
      {draft && <Draft key={draft} initial={draft} label="Your message" />}
    </>
  );
}
type Commit = { sha: string; commit: { message: string } };
function GithubBuilder() {
  const {paid}=useFeatureAccess();
  const [repo, setRepo] = useState("");
  const [options, setOptions] = useState<Commit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [action, setAction] = useState("");
  const [impact, setImpact] = useState("");
  const [draft, setDraft] = useState("");
  async function lookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const path = String(form.get("repository"))
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\/$/, "")
      .replace(/\.git$/i, "");
    const user = String(form.get("user")).trim();
    setOptions([]);
    setError("");
    if (!/^[\w-]+\/[\w.-]+$/.test(path) || /\/\.{1,2}$/.test(path) || !/^[\w-]+$/.test(user))
      return setError("Use owner/repository and your GitHub username.");
    setBusy(true);
    try {
      const res = await fetch(
        "/api/jobs/github-commits?" + new URLSearchParams({repo:path,author:user}),
        { credentials: "same-origin", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(12000) },
      );
      if (!res.ok) throw Error();
      const data: Commit[] = await res.json();
      setRepo(path);
      setOptions(data);
      if (!data.length) setError("No matching commits on the default branch. Check the username or write a contribution below.");
    } catch {
      setError("Couldn’t read that public repository. Check the name or write a contribution below.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!paid && <p className="text-sm">Preview one public commit. <Link href="/pricing" className="underline">Explore up to 30 with Basic</Link></p>}
      <details open>
        <summary className="cursor-pointer font-bold">Import public commits</summary>
        <form onSubmit={lookup} className="space-y-3 mt-3">
          <label className="block">
            Public GitHub repository
            <input className={input} placeholder="owner/repository" name="repository" maxLength={180} required />
          </label>
          <label className="block">
            Your GitHub username
            <input className={input} required name="user" maxLength={40} />
          </label>
          <p className="text-xs">This sends the repository and username directly to GitHub. Public commits only.</p>
          <button className="rw-btn w-full" disabled={busy}>
            {busy ? "Looking up commits…" : "Find commits"}
          </button>
        </form>
      </details>
      <p role="status">{error}</p>
      {options.length > 0 && (
        <div className="max-h-52 space-y-2 overflow-y-auto">
          <strong>{repo}</strong>
          {options.map((c) => {
            const title = c.commit.message.split("\n")[0];
            return (
              <div key={c.sha} className="flex items-center gap-2">
                <button
                  className={item + " min-w-0 break-all"}
                  onClick={() => {
                    const summary = title
                      .replace(/^\w+(\([^)]+\))?!?:\s*/, "")
                      .replace(/\s*\(#\d+\)$/, "")
                      .trim();
                    const verbs: Record<string, string> = {
                      fix: "Fixed",
                      add: "Added",
                      build: "Built",
                      implement: "Implemented",
                      create: "Created",
                      improve: "Improved",
                      update: "Updated",
                      refactor: "Refactored",
                      remove: "Removed",
                      write: "Wrote",
                      reduce: "Reduced",
                      support: "Supported",
                      enable: "Enabled",
                    };
                    setAction(summary.replace(/^\w+/, (v) => verbs[v.toLowerCase()] || v[0].toUpperCase() + v.slice(1)));
                    setDraft("");
                    setImpact("");
                  }}
                >
                  {title}
                </button>
                <a
                  href={"https://github.com/" + repo + "/commit/" + c.sha}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={"View commit " + c.sha.slice(0, 7)}
                >
                  <ArrowUpRight size={18} />
                </a>
              </div>
            );
          })}
        </div>
      )}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (action.trim())
            setDraft(
              "• " + action.trim().replace(/[.]+$/, "") + (impact.trim() ? ", " + impact.trim().replace(/[.]+$/, "") : "") + ".",
            );
        }}
      >
        <label className="block font-bold">
          Your contribution
          <textarea
            className={input}
            required
            placeholder="Select a commit or describe your work"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
        </label>
        <label className="block">
          Verified impact (optional)
          <input
            className={input}
            value={impact}
            onChange={(e) => setImpact(e.target.value)}
            placeholder="helping users recover a lost draft"
          />
        </label>
        <button className="rw-btn dark w-full">Build resume bullet</button>
      </form>
      {draft && (
        <>
          <Draft key={draft} label="Review your bullet" initial={draft} />
          <ToolCta href="/dashboard/resume" openLabel="Open resume builder">
            Open resume builder
          </ToolCta>
        </>
      )}
    </>
  );
}

function Shortlist() {
  const [list, setList] = useState<Listing[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function find(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const jobs = await getData<Listing[]>(
        "/api/jobs?search=" + encodeURIComponent(String(new FormData(e.currentTarget).get("search")).trim()),
      );
      if (jobs.length < 2) setMessage("Try a broader search to find at least two roles.");
      else setList(jobs);
    } catch {
      setMessage("Search is unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return list.length ? (
    <>
      <button type="button" className="underline" onClick={() => setList([])}>
        Start a new search
      </button>
      <PreviewScoreForm listings={list} fixHref="/tools/resume-job-comparison" />
    </>
  ) : (
    <>
      <form onSubmit={find}>
        <label>
          Job title, skill or company
          <input className={input} name="search" type="search" maxLength={120} placeholder="Leave blank for recent jobs" />
        </label>
        <button className="rw-btn mt-4 w-full" disabled={busy}>
          {busy ? "Searching…" : "Find jobs to compare"}
        </button>
      </form>
      <p role="status">{message}</p>
      <p>Sign in to compare up to three openings. Guests can check one job.</p>
    </>
  );
}

function Planner({ routine }: { routine: boolean }) {
  const { status } = useSession();
  const [term, setTerm] = useState("");
  const [country, setCountry] = useState("");
  const [minScore, setScore] = useState(80);
  const [ready, setReady] = useState(false);
  const query = routine
    ? new URLSearchParams({ view: "autopilot", role: term.trim(), country, minScore: String(minScore) })
    : new URLSearchParams({ board: term.trim() });
  const href = (routine ? "/dashboard/mcp?" : "/dashboard/apply?") + query;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (term.trim() && (!routine || countryName(country))) setReady(true);
      }}
      onChange={() => setReady(false)}
    >
      <label className="block font-bold">
        Job title
        <input
          className={input}
          value={term}
          required
          maxLength={72}
          pattern=".*\S.*"
          placeholder="Product designer"
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>
      {routine && (
        <>
          <label className="block font-bold">
            Country code
            <input
              className={input}
              value={country}
              required
              maxLength={2}
              placeholder="PT"
              onChange={(e) => setCountry(e.target.value.toUpperCase())}
            />
          </label>
          <span className="block text-xs">
            {countryName(country) || (country ? "Enter a valid two-letter country code." : "Use the country you can work from.")}
          </span>
          <label className="block font-bold">
            Minimum hiring score · {minScore}
            <input
              type="range"
              className="w-full accent-primary mt-3"
              min="1"
              max="100"
              value={minScore}
              onChange={(e) => setScore(Number(e.target.value))}
            />
          </label>
        </>
      )}
      {ready ? (
        <div className="rounded-xl border border-primary/15 bg-white p-4">
          <strong>
            {term.trim()}
            {routine ? " · " + countryName(country) + " · " + minScore + "+" : " · Remote jobs"}
          </strong>
          <p className="my-3">
            {routine
              ? "Choose a CV, daily limit and tailoring policy in your dashboard. Review the routine before authorizing it."
              : "Select a matching role from the job board in your application workspace, then choose your resume."}
          </p>
          <Link className="rw-btn" href={status === "authenticated" ? href : signupWithNext(href, "discovery")}>
            {routine ? "Review routine" : "Continue to applications"}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : (
        <button className="rw-btn w-full" disabled={routine && country.length === 2 && !countryName(country)}>
          {routine ? "Preview routine" : "Prepare job search"}
        </button>
      )}
      <p className="text-xs">You’ll review the details in your account. This step sends no applications.</p>
    </form>
  );
}

export default function DiscoveryPanel({ kind }: { kind: DiscoveryKey }) {
  return (
    <div
      id="try-tool"
      tabIndex={-1}
      className="rw-box scroll-mt-28 space-y-4 !bg-[#f9f8f1] text-primary text-sm leading-relaxed [overflow-wrap:anywhere]"
    >
      <h2 className="text-xl font-extrabold tracking-tight">{names[kind]}</h2>
      {kind === "agent" ? (
        <>
          {(
            [
              ["search", "Find remote jobs that match my experience"],
              ["tracker", "Review applications that need a follow-up"],
              ["interview", "Practise for my next interview"],
            ] as const
          ).map(([start, label]) => (
            <ToolCta
              key={start}
              className={item + " !bg-white !text-primary !justify-between !rounded-xl !whitespace-normal"}
              href={"/dashboard/agent?start=" + start}
              openLabel={label}
            >
              <Sparkles size={16} />
              {label}
            </ToolCta>
          ))}
          <p>Open an editable prompt in Agent. You decide when to send it.</p>
        </>
      ) : kind === "referrals" ? (
        <Referral />
      ) : kind === "apply" || kind === "autopilot" ? (
        <Planner routine={kind === "autopilot"} />
      ) : kind === "github" ? (
        <GithubBuilder />
      ) : kind === "compare" ? (
        <Shortlist />
      ) : (
        <Finder kind={kind} />
      )}
    </div>
  );
}
