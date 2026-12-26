"use client";

import { useId, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, Clipboard, FileText, LoaderCircle, Upload, X } from "lucide-react";
import { useFeatureAccess } from "@/app/lib/settings/useFeatureAccess";
import { useSession } from "next-auth/react";
import { useGuestCheck } from "./useGuestCheck";
import FeatureTerms from "./FeatureTerms";
import { loginWithNext, signupWithNext } from "@/app/lib/next-url";
import ListingSelect, { type Listing } from "./ListingSelect";
import PreviewReport, { type PreviewResult } from "./PreviewReport";
import dynamic from "next/dynamic";
const SavedResumePicker = dynamic(() => import("./SavedResumePicker"));

const jobLabel = (job?: Listing) => (job ? job.title + (job.company?.name ? " · " + job.company.name : "") : "");

const RESUME_MAX = 20_000;
const POSTING_MAX = 15_000;
const FILE_MAX_BYTES = 4 * 1024 * 1024;
const ACCEPT = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

type ResumeFile = { name: string; type: string; data: string };

/** The file as `{name, type, data}` with base64 data, the way /api/public/score takes it. */
const readFile = (file: File) =>
  new Promise<ResumeFile>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, type: file.type, data: String(reader.result).replace(/^data:[^,]*,/, "") });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** A job link or slug rather than posting text: one line, no spaces. */
const looksLikeLink = (value: string) => {
  const v = value.trim();
  return v.length > 0 && v.length <= 2048 && !/\s/.test(v) && (/^https?:\/\//i.test(v) || /remoteworldwide\.io\//i.test(v));
};

const FIELD =
  "mt-1.5 block w-full resize-y rounded-xl border border-primary/15 bg-white px-3.5 py-3 text-sm leading-relaxed text-primary placeholder:text-primary/40 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

export default function PreviewScoreForm({ fixHref, slug, listings }: { fixHref: string; slug?: string; listings?: Listing[] }) {
  const uid = useId();
  const compact = Boolean(slug || listings);
  const [source, setSource] = useState<"link" | "text" | "board" | "general">(listings ? "board" : "link");
  const [options, setOptions] = useState(listings);
  const [selected, choose] = useState(listings?.[0]?.slug || "");
  const [paste, setPaste] = useState(false);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  function pick(file: File) {
    if (!file.size || file.size > FILE_MAX_BYTES || !/[.](pdf|docx|txt)$/i.test(file.name))
      return setError("Choose a PDF, DOCX or TXT up to 4 MB.");
    setError(null);
    setResume("");
    setFile(file);
  }
  const [term, setTerm] = useState("");
  const [searching, setSearching] = useState(false);
  async function browse(search = "") {
    setSource("board");
    if (searching) return;
    setSearching(true);
    setExtra([]);
    choose("");
    setOptions(undefined);
    setError(null);
    try {
      const res = await fetch("/api/jobs?search=" + encodeURIComponent(search.trim()));
      const body = await res.json();
      if (!res.ok) throw Error();
      if (!body.data?.length) return setError("No jobs found. Try another search.");
      setOptions(body.data);
      choose(body.data[0].slug);
      setError(null);
    } catch {
      setError("The board is unavailable. Paste a job description instead.");
    } finally {
      setSearching(false);
    }
  }
  const [resume, setResume] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsCredits, setNeedsCredits] = useState(false);
  const { status } = useSession();
  const guest = status === "unauthenticated";
  const { paid,remaining }=useFeatureAccess();
  const { used, markUsed } = useGuestCheck(guest);
  const [results, setResults] = useState<PreviewResult[]>([]);
  const [original, setOriginal] = useState("");
  const [draft, change] = useState("");
  const [lastChecked, setLastChecked] = useState("");
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState("");
  const [extra, setExtra] = useState<string[]>([]);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const isBoard = !slug && source === "board";
  const general = !slug && source === "general";
  const comparing = isBoard && extra.length > 0;
  const checks = comparing ? extra.length + 1 : 1;
  const price = guest ? "One free check per IP address" : checks + (checks === 1 ? " credit" : " credits");
  const loginHref = loginWithNext(fixHref, "tools-score");
  const result = results[active];
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (results.length) panel.current?.focus();
  }, [results]);
  async function check(recheck = false) {
    if (pending.current || status === "loading" || used || (!paid && comparing)) return;
    setError(null);
    setNeedsCredits(false);
    const resumeText = (recheck ? draft : resume).trim();
    const upload = !recheck && file;
    if (!upload && resumeText.length < 50) return setError("Add at least 50 characters of resume text.");
    if (resumeText.length > RESUME_MAX) return setError("Shorten the resume to 20,000 characters.");
    if (isBoard && !selected) return setError("Select a job on the board.");
    if (!slug && source === "link" && !looksLikeLink(url)) return setError("Enter a public job link or choose Paste text.");
    if (!slug && source === "text" && description.trim().length < 50) return setError("Paste the full job posting.");
    const targets = slug ? [slug] : isBoard ? [selected, ...extra] : [source === "link" ? url.trim() : ""];
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    const rows: PreviewResult[] = [];
    const failures: string[] = [];
    let text = resumeText;
    try {
      const resumeFile = upload ? await readFile(upload) : null;
      for (const target of targets) {
        if (controller.signal.aborted) return;
        setProgress(
          targets.length > 1 ? "Checking " + (rows.length + failures.length + 1) + " of " + targets.length + "…" : "Scoring…",
        );
        const label = options?.find((o) => o.slug === target)?.title;
        try {
          const res = await fetch("/api/public/score", {
            method: "POST",
            signal: controller.signal,
            cache: "no-store",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              details: true,
              compare: comparing,
              creditCost: guest ? 0 : 1,
              requestId: crypto.randomUUID(),
              ...(resumeFile && !text ? { resumeFile } : { resumeText: text }),
              ...(general ? { general: true } : target ? { job: target } : { postingText: description.trim() }),
            }),
          });
          const raw = await res.text();
          let body: { code?: string; message?: string; data?: PreviewResult };
          try {
            body = JSON.parse(raw);
          } catch {
            body = {};
          }
          if (!res.ok || !body?.data) {
            if (res.status===402) setNeedsCredits(true);
            if (body.code === "free_used") markUsed();
            const wait = Number(res.headers.get("retry-after"));
            const fallback =
              res.status === 429
                ? wait > 0
                  ? "Free check limit reached. Try again in " + Math.ceil(wait / 60) + " min."
                  : "Free check limit reached. Try again later."
                : "Could not score this posting. Try again.";
            failures.push((label ? label + " — " : "") + (body?.message || fallback));
            if ([401, 402, 403, 409, 413, 415, 422, 429, 503].includes(res.status)) break;
            continue;
          }
          if (guest) markUsed();
          const row = body.data;
          if(!guest)window.dispatchEvent(new Event("rww-fit-used"));
          text = text || row.details?.draft || "";
          rows.push({ ...row, title: row.title || label });
        } catch {
          if (controller.signal.aborted) return;
          failures.push("Unable to reach the scorer. Try again.");
          break;
        }
      }
      if (controller.signal.aborted) return;
      if (rows.length) {
        if (!recheck) setOriginal(text);
        change(text);
        setLastChecked(text);
        setResults(rows.sort((a, b) => b.score - a.score));
        setActive(0);
      }
      setError(failures.join(" ") || null);
    } catch {
      setError("Unable to read this file. Try pasting the text.");
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }
  const ready = Boolean(file || resume.trim().length >= 50);
  function goTo(next: number) {
    setReached((value) => Math.max(value, next));
    setError(null);
    setStep(next);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (listings && step < 2) {
      if (step === 0 && !file && resume.trim().length < 50) return setError("Add at least 50 characters of resume text.");
      if (step === 1 && !selected) return setError("Choose a job to continue.");
      goTo(step + 1);
      return;
    }
    void check();
  }
  if (result)
    return (
      <section
        ref={panel}
        tabIndex={-1}
        className={(compact ? "min-w-0 py-2" : "rw-box min-w-0") + " scroll-mt-24 outline-none"}
        aria-label="Resume results"
      >
        {listings && <h3>Check resume fit</h3>}
        {comparing && (
          <div className="space-y-2 mb-4">
            <b>Compare matches</b>
            {results.map((row, i) => (
              <button
                type="button"
                key={i}
                className="flex gap-2 w-full text-left border rounded-lg p-2 text-sm aria-pressed:bg-secondary"
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                <b>{row.score}</b>
                {row.title}
              </button>
            ))}
          </div>
        )}
        <fieldset disabled={busy} className="min-w-0">
          <PreviewReport result={result} original={original} draft={draft} change={change} />
          {lastChecked !== draft && <p className="mt-2 text-xs font-bold">The scores still reflect your previous draft.</p>}
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-800">
              {error} {needsCredits && <Link className="underline" href="/dashboard/settings/billing">View plans</Link>}
            </p>
          )}
          {guest ? (
            <Link href={loginHref} className="rw-btn mt-4 w-full">
              Sign in to check again
            </Link>
          ) : (
            original && (
              <button type="button" className="rw-btn mt-4 w-full" onClick={() => void check(true)}>
                {busy ? progress : "Score again · " + price}
              </button>
            )
          )}
          <button
            type="button"
            className="text-sm font-bold mt-4 underline w-full"
            onClick={() => {
              if (draft || original) {
                setFile(null);
                setPaste(true);
                setResume(draft);
              }
              setStep(0);
              setResults([]);
              setActive(0);
              setError(null);
            }}
          >
            Change resume or job
          </button>
          <Link
            href={status === "authenticated" ? "/dashboard/ats" : signupWithNext(fixHref, "tools-score")}
            className="flex justify-center mt-4 text-sm underline"
          >
            {status === "authenticated" ? "Open full checker" : "Sign up to continue"}
          </Link>
        </fieldset>
      </section>
    );

  if (used && !busy)
    return (
      <section aria-label="Resume check access">
        {listings && <h3>Check resume fit</h3>}
        <p className="text-sm">
          The free check for this network has been used. Sign in to check another resume for one credit per job.
        </p>
        <Link href={loginHref} className="rw-btn mt-3 w-full">
          Sign in to continue
        </Link>
      </section>
    );

  const resumeField = (
    <fieldset disabled={busy} inert={!!listings && step !== 0} aria-label={listings ? "Resume" : undefined}>
      {!compact && <legend>1. Your resume</legend>}
      <div className={compact && !file && !paste ? "rw-resume-options" : undefined}>
        {file ? (
          <div className="rw-drop">
            <FileText />
            <strong className="break-all">{file.name}</strong>
            <button
              type="button"
              onClick={() => {
                setFile(null);
              }}
              className="inline-flex items-center gap-1 underline"
            >
              <X size={15} /> Remove file
            </button>
          </div>
        ) : paste ? (
          <textarea
            id={uid}
            aria-label="Resume text"
            maxLength={RESUME_MAX}
            value={resume}
            rows={compact ? 4 : 6}
            placeholder="Paste your resume"
            onChange={(e) => setResume(e.target.value)}
            className={FIELD}
          />
        ) : (
          <label
            className="rw-drop"
            title={compact ? "Drop or select a PDF, DOCX or TXT file up to 4 MB" : undefined}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0] && !busy) pick(e.dataTransfer.files[0]);
            }}
          >
            <Upload size={listings ? 22 : compact ? 16 : 23} aria-hidden />
            {compact ? (
              <>
                Upload resume
                <span className="sr-only">Drop or select a PDF, DOCX or TXT file up to 4 MB.</span>
              </>
            ) : (
              <>
                <b>Drop your resume here</b>
                <span>PDF, Word or text · Browse files</span>
              </>
            )}
            <input
              type="file"
              className="sr-only"
              accept={ACCEPT}
              onChange={(e) => {
                if (e.target.files?.[0]) pick(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </label>
        )}
        {!file && (
          <button
            type="button"
            className={compact && !paste ? "rw-paste" : "text-xs underline py-2"}
            onClick={() => {
              setPaste(!paste);
              setResume("");
              setError(null);
            }}
          >
            {paste ? (
              "Upload a file"
            ) : compact ? (
              <>
                <Clipboard size={15} aria-hidden /> Paste text
              </>
            ) : (
              "Paste resume text"
            )}
          </button>
        )}
      </div>
      {status === "authenticated" && !slug && (
        <SavedResumePicker
          onPick={(text) => {
            setResume(text);
            setFile(null);
            setPaste(true);
            setError(null);
          }}
        />
      )}
    </fieldset>
  );
  return (
    <>
      {listings && (
        <div className="rw-fit-heading">
          <h3>Check resume fit</h3>
          <Select.Root
            value={String(step)}
            disabled={busy || reached === 0}
            onValueChange={(value) => {
              if (value) goTo(Number(value));
            }}
          >
            <Select.Trigger className="rw-fit-progress" aria-label={`Step ${step + 1} of 3`}>
              <span aria-live="polite">Step {step + 1} of 3</span>
              {reached > 0 && (
                <Select.Icon asChild>
                  <ChevronDown size={13} aria-hidden />
                </Select.Icon>
              )}
            </Select.Trigger>
            <Select.Portal>
              <Select.Content
                position="popper"
                align="end"
                sideOffset={5}
                collisionPadding={12}
                className="z-[100] rounded-xl border border-primary/15 bg-white p-1 text-primary shadow-md"
              >
                <Select.Viewport>
                  {["Your resume", "Choose a job", "Compare jobs"].slice(0, reached + 1).map((label, i) => (
                    <Select.Item
                      key={label}
                      value={String(i)}
                      disabled={i > step && (!ready || (i === 2 && !selected))}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold outline-none data-[highlighted]:bg-primary2 data-[disabled]:opacity-50"
                    >
                      <Select.ItemText>{label}</Select.ItemText>
                      <Select.ItemIndicator>
                        <Check size={15} className="text-[#295b43]" aria-hidden />
                      </Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </div>
      )}
      <form
        aria-label="Score your resume against a job"
        onSubmit={submit}
        className={compact ? "rw-fit rw-fit-compact" : "rw-fit rw-fit-full rw-box"}
        noValidate
      >
        {listings && (
          <>
            {step !== 0 && <p className="rw-fit-caption">{step === 1 ? "Choose a job" : "Compare jobs"}</p>}
            <div className="rw-fit-window">
              <div className="rw-fit-slides" style={{ transform: "translateX(" + -100 * step + "%)" }}>
                {resumeField}
                <fieldset disabled={busy} inert={step !== 1} aria-label="Choose a job">
                  <ListingSelect
                    jobs={listings}
                    disabled={busy}
                    value={selected}
                    onChange={(value) => {
                      choose(value);
                      setExtra(extra.filter((id) => id !== value));
                      setError(null);
                    }}
                  />
                </fieldset>
                <fieldset disabled={busy} inert={step !== 2} aria-label="Compare jobs">
                  <ul className="space-y-2.5 pb-0.5 pr-0.5">
                    {[selected, ...extra].map((id, index) => {
                      const job = listings.find((item) => item.slug === id);
                      if (!job) return null;
                      return (
                        <li key={id} className="rw-compare-job">
                          <div>
                            {job.title}
                            {job.company?.name && <span>{job.company.name}</span>}
                          </div>
                          {index > 0 && (
                            <button
                              type="button"
                              className="rw-remove-job"
                              aria-label={"Remove " + jobLabel(job)}
                              onClick={() => {
                                setExtra(extra.filter((value) => value !== id));
                                setError(null);
                              }}
                            >
                              <X size={16} />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {extra.length < 2 && listings.length > extra.length + 1 && (
                    <ListingSelect
                      compare
                      jobs={listings.filter((job) => job.slug !== selected && !extra.includes(job.slug))}
                      disabled={busy}
                      value=""
                      onChange={(value) => {
                        setExtra([...extra, value]);
                        setError(null);
                      }}
                    />
                  )}
                  <p className="mt-2 text-xs text-primary/65">{extra.length + 1} of 3 jobs</p>
                </fieldset>
              </div>
            </div>
          </>
        )}
        {!listings && resumeField}
        {!slug && !listings && (
          <fieldset disabled={busy}>
            {!compact && (
              <>
                <legend>2. The job</legend>
                <div className="rw-source">
                  {(["link", "text", "board", "general"] as const).map((mode, i) => (
                    <button
                      type="button"
                      disabled={searching}
                      key={mode}
                      aria-pressed={source === mode}
                      onClick={() => {
                        setError(null);
                        if (mode === "board" && !options) void browse(term);
                        else setSource(mode);
                      }}
                    >
                      {["Paste a link", "Paste text", "Pick from board", "General check"][i]}
                    </button>
                  ))}
                </div>
              </>
            )}
            {isBoard && (
              <div className="space-y-2">
                {!compact && (
                  <div className="flex gap-2">
                    <input
                      aria-label="Find a job"
                      type="search"
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                      placeholder="Title or company"
                      className="border rounded-lg p-2 text-sm w-full min-w-0"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void browse(term);
                        }
                      }}
                    />
                    <button
                      className="font-bold text-sm underline"
                      type="button"
                      disabled={searching}
                      onClick={() => void browse(term)}
                    >
                      Find jobs
                    </button>
                  </div>
                )}
                {searching ? (
                  <p role="status">Finding jobs…</p>
                ) : (
                  <>
                    <p className="text-sm font-semibold">Choose a job</p>
                    <ListingSelect
                      jobs={options ?? []}
                      value={selected}
                      disabled={busy}
                      onChange={(value) => {
                        choose(value);
                        setExtra([]);
                        setError(null);
                      }}
                    />
                    {(options?.length ?? 0) > 1 && (
                      <details className="py-2 text-sm">
                        <summary className="font-bold cursor-pointer">
                          Compare up to 3 jobs{extra.length ? " (" + (extra.length + 1) + " selected)" : ""}
                        </summary>
                        <p className="text-xs py-2">Each job uses one credit when signed in.</p>
                        <div className="max-h-44 overflow-y-auto">
                          {options
                            ?.filter((o) => o.slug !== selected)
                            .map((o) => (
                              <label className="flex gap-2 items-start py-1.5" key={o.slug}>
                                <input
                                  className="mt-1 accent-primary"
                                  type="checkbox"
                                  checked={extra.includes(o.slug)}
                                  disabled={extra.length >= 2 && !extra.includes(o.slug)}
                                  onChange={(e) => setExtra(e.target.checked ? [...extra, o.slug] : extra.filter((x) => x !== o.slug))}
                                />
                                <span>
                                  {o.title}
                                  {o.company?.name ? " · " + o.company.name : ""}
                                </span>
                              </label>
                            ))}
                        </div>
                      </details>
                    )}
                  </>
                )}
              </div>
            )}
            {!isBoard && !general && (
              <textarea
                name="job"
                aria-label="Job posting"
                value={source === "link" ? url : description}
                onChange={(e) => (source === "link" ? setUrl(e.target.value) : setDescription(e.target.value))}
                maxLength={source === "link" ? 2048 : POSTING_MAX}
                rows={source === "link" ? 2 : 6}
                placeholder={source === "link" ? "Paste a public job link" : "Paste the full job description"}
                className={FIELD}
              />
            )}
            {source === "link" && (
              <p className="text-xs mt-3">Use a public HTTPS link. For private or sign-in pages, paste the text.</p>
            )}
            {general && <p className="text-sm">No job needed. Check readability, structure and the impact of your experience.</p>}
          </fieldset>
        )}
        <div className="col-span-full">
          {error ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-[#b23c26]">
              {error} {needsCredits && <Link className="underline" href="/dashboard/settings/billing">View plans</Link>}
            </p>
          ) : null}
          {(!compact || listings || file || resume.trim() || busy) && (
            <>
              <div className={listings ? "rw-fit-nav" : "mt-3"}>
                {listings && step > 0 && (
                  <button className="rw-fit-back" type="button" disabled={busy} onClick={() => goTo(step - 1)}>
                    Back
                  </button>
                )}
                {!paid && comparing && (!listings || step === 2) ? (
                  <Link href={guest?loginHref:"/pricing"} className="rw-btn flex-1">
                    {guest?"Sign in to compare":"Compare with Basic"}
                  </Link>
                ) : (
                  <button
                    type="submit"
                    disabled={
                      status === "loading" ||
                      busy ||
                      searching ||
                      (!file && !resume.trim()) ||
                      (isBoard && !selected && (!listings || step !== 0))
                    }
                    className="rw-btn w-full disabled:opacity-50"
                  >
                    {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
                    {busy
                      ? progress
                      : listings && step < 2
                        ? "Continue"
                        : comparing
                          ? "Compare matches"
                          : slug
                            ? "Check my fit"
                            : "Check my resume"}
                  </button>
                )}
              </div>
              {(!listings || step === 2) && status !== "loading" && (
                <p className="mt-2 text-center text-xs font-semibold text-primary/70">
                  {!paid && comparing ? "Compare up to three jobs on Basic or above." : price}
                  {!guest && remaining!==null && <span className="block">{remaining} fit checks left this month · <Link className="underline" href="/pricing">View plans</Link></span>}
                </p>
              )}
            </>
          )}
          {(!listings || step === 2) && <FeatureTerms resume />}
        </div>
      </form>
    </>
  );
}
