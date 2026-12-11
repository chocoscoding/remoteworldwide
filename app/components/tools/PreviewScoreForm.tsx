"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, FileText, LoaderCircle, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { JOIN_LOOKS } from "@/app/components/waitlist/JoinLink";
import { signupWithNext } from "@/app/lib/next-url";

// The ATS resume checker's free try, for signed-out visitors (/tools/ats-resume-checker hero): paste
// a resume, then a job posting or a Remote Worldwide job link, and see the score and the top three
// gaps. POST /api/public/score (rewritten to the backend, which rate limits it and asks the AI
// service's scorer). Nothing is saved; an uploaded resume's email joins the mail list only when the
// visitor ticks the opt-in box (unticked by default). A client component so the page stays static.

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

type Result = { score: number; gaps: string[] };

/** A job link or slug rather than posting text: one line, no spaces. */
const looksLikeLink = (value: string) => {
  const v = value.trim();
  return v.length > 0 && v.length < 400 && !/\s/.test(v) && (/^https?:\/\//i.test(v) || /remoteworldwide\.io\//i.test(v));
};

const FIELD =
  "mt-1.5 block w-full resize-y rounded-xl border border-primary/15 bg-white px-3.5 py-3 text-sm leading-relaxed text-primary placeholder:text-primary/40 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";
const LABEL = "text-xs font-extrabold uppercase tracking-[0.12em] text-primary/60";

export default function PreviewScoreForm({ fixHref }: { fixHref: string }) {
  const [resume, setResume] = useState("");
  const [file, setFile] = useState<File | null>(null);
  // Unticked by default: an uploaded resume's email joins the job tips list only if this is ticked.
  const [mailOptIn, setMailOptIn] = useState(false);
  const [job, setJob] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const resumeText = resume.trim();
    const jobText = job.trim();
    if (!file && resumeText.length < 50) return setError("Upload your resume or paste it first.");
    if (!jobText) return setError("Paste the job posting or a Remote Worldwide job link.");
    const link = looksLikeLink(jobText);
    if (!link && jobText.length < 50) return setError("Paste the full job posting.");

    setBusy(true);
    try {
      const resumePart = file ? { resumeFile: await readFile(file), mailOptIn } : { resumeText };
      const res = await fetch("/api/public/score", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(link ? { ...resumePart, job: jobText } : { ...resumePart, postingText: jobText }),
      });
      const raw = await res.text();
      let body: { message?: string; data?: Result | null } | null = null;
      try {
        body = JSON.parse(raw);
      } catch {
        body = null;
      }
      if (!res.ok || !body?.data) {
        // A rate limit answers plain text; everything else is the backend's own message.
        setError(body?.message ?? (raw && raw.length < 200 ? raw : "That score could not be worked out. Try again."));
        return;
      }
      setResult(body.data);
    } catch {
      setError("Could not reach Remote Worldwide. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="rounded-[22px] border border-primary/10 bg-white p-5 sm:p-7" aria-live="polite">
        <p className={LABEL}>Your match</p>
        <p className="mt-2 flex items-baseline gap-1.5">
          <span className="text-6xl font-extrabold tabular-nums tracking-tight">{result.score}</span>
          <span className="text-lg font-bold text-primary/50">/ 100</span>
        </p>
        {result.gaps.length ? (
          <>
            <p className="mt-6 text-sm font-bold">What this job asks for that your resume does not show yet</p>
            <ol className="mt-2">
              {result.gaps.map((gap, i) => (
                <li key={gap} className="flex items-start gap-3 border-t border-primary/10 py-3 text-sm first:border-t-0">
                  <span className="grid h-6 w-6 flex-none place-content-center rounded-md bg-secondary text-xs font-extrabold tabular-nums" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="pt-0.5 font-semibold">{gap}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="mt-6 text-sm font-semibold">Nothing big is missing for this job.</p>
        )}
        <Link href={signupWithNext(fixHref)} className={cn("group mt-6 inline-flex w-full items-center justify-center gap-2", JOIN_LOOKS.ink)}>
          Sign up free to fix these
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <button
          type="button"
          onClick={() => setResult(null)}
          className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center text-sm font-bold text-primary underline decoration-secondary2 decoration-2 underline-offset-4 hover:decoration-primary">
          Score another job
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-[22px] border border-primary/10 bg-white p-5 sm:p-7" noValidate>
      <p className="text-lg font-extrabold">Score your resume against a job</p>
      <div className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="preview-resume" className={LABEL}>
            Your resume
          </label>
          {file ? null : (
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-primary/15 px-3 text-xs font-bold text-primary hover:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              <Upload className="h-3.5 w-3.5" aria-hidden />
              Upload PDF or DOCX
              <input
                type="file"
                accept={ACCEPT}
                className="sr-only"
                onChange={(e) => {
                  const picked = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  if (!picked) return;
                  if (picked.size > FILE_MAX_BYTES) return setError("That file is too large. Upload one under 4 MB.");
                  setError(null);
                  setFile(picked);
                }}
              />
            </label>
          )}
        </div>
        {file ? (
          <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-primary/15 bg-white px-3.5 py-3">
            <FileText className="h-5 w-5 flex-none text-primary/60" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{file.name}</span>
            <button
              type="button"
              onClick={() => setFile(null)}
              aria-label={`Remove ${file.name}`}
              className="grid h-8 w-8 flex-none place-content-center rounded-lg text-primary/60 hover:bg-primary/5 hover:text-primary">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : (
          <textarea
            id="preview-resume"
            name="resume"
            value={resume}
            onChange={(e) => setResume(e.target.value)}
            maxLength={RESUME_MAX}
            rows={7}
            placeholder="Paste the text of your resume, or upload it"
            className={FIELD}
          />
        )}
      </div>
      <label className="mt-4 block">
        <span className={LABEL}>The job</span>
        <textarea
          name="job"
          value={job}
          onChange={(e) => setJob(e.target.value)}
          maxLength={POSTING_MAX}
          rows={5}
          placeholder="Paste the job posting, or a Remote Worldwide job link"
          className={FIELD}
        />
      </label>
      {file ? (
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-primary/75">
          <input
            type="checkbox"
            name="mailOptIn"
            checked={mailOptIn}
            onChange={(e) => setMailOptIn(e.target.checked)}
            className="mt-0.5 h-4 w-4 flex-none accent-primary"
          />
          <span>Send job tips to the email on my resume. Unsubscribe anytime.</span>
        </label>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-semibold text-[#b23c26]">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className={cn("group mt-5 inline-flex w-full items-center justify-center gap-2 disabled:opacity-70", JOIN_LOOKS.ink)}>
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {busy ? "Scoring" : "Score my resume"}
      </button>
      <p className="mt-3 text-center text-xs text-primary/55">
        No account needed. Your resume is never saved.
      </p>
    </form>
  );
}
