"use client";
import { useState } from "react";

type State = "satisfied" | "partial" | "missing" | "undetermined";
export type PreviewResult = {
  title?: string | null;
  score: number;
  gaps: string[];
  details?: {
    general: boolean;
    draft?: string;
    metrics: { label: string; value: number }[];
    advice: { title: string; detail: string }[];
    requirements: { text: string; required: boolean; state: State; evidence: string[] }[];
    notes: string[];
  };
};
const labels = { satisfied: "Found", partial: "Partly covered", missing: "Missing", undetermined: "Needs review" };

// Tighten the candidate's own wording without inserting job keywords or invented results.
export function shorterLine(line: string) {
  return line
    .replace(
      /^(\s*(?:[-•*]\s*)?)(?:I was )?responsible for (developing|designing|implementing|launching|managing|delivering|maintaining|creating|building|leading|organizing|improving|testing|supporting|reducing|increasing|automating)\b/i,
      (_, prefix: string, word: string) => {
        const root = word.toLowerCase().slice(0, -3);
        const verb =
          ({ build: "built", lead: "led" } as Record<string, string>)[root] ?? (root.endsWith("e") ? root + "d" : root + "ed");
        return prefix + verb[0].toUpperCase() + verb.slice(1);
      },
    )
    .replace(/\bin order to\b/gi, "to")
    .replace(/\ba total of (\d)/gi, "$1")
    .replace(/\bworked collaboratively with\b/gi, "collaborated with");
}
export default function PreviewReport({
  result,
  draft,
  change,
  original,
}: {
  result: PreviewResult;
  draft: string;
  change: (s: string) => void;
  original: string;
}) {
  const report = result.details;
  const [editing, setEditing] = useState(false);
  const lines = draft.split("\n");
  const changes = lines
    .map((before, index) => ({ index, before, after: shorterLine(before) }))
    .filter((row) => row.before !== row.after);
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([draft], { type: "text/plain;charset=utf-8" }));
    a.download = "resume-review.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="space-y-4 break-words text-left text-sm">
      <header>
        <p className="font-bold">{report?.general ? "General resume check" : result.title || "Your job match"}</p>
        <p className="mt-1">
          <b className="text-5xl">{result.score}</b> / 100
        </p>
      </header>
      {report?.metrics.map((metric, i) => (
        <div key={i}>
          <div className="flex justify-between gap-3">
            <span>{metric.label}</span>
            <b>{Math.round(metric.value)}%</b>
          </div>
          <progress className="w-full accent-primary" max={100} value={metric.value} />
        </div>
      ))}
      {report?.advice.map(({ title, detail }, i) => (
        <div className="rounded-xl bg-[#f5f6dd] p-3" key={i}>
          <b>{title}</b>
          <p>{detail}</p>
        </div>
      ))}
      {!!result.gaps.length && (
        <div>
          <b>What to work on first</b>
          <ul className="list-disc pl-5">
            {result.gaps.map((gap, i) => (
              <li key={i}>{gap}</li>
            ))}
          </ul>
        </div>
      )}
      {report && !report.general && (
        <details open>
          <summary className="cursor-pointer font-extrabold">Requirements ({report.requirements.length})</summary>
          {!report.requirements.length && <p>No requirements could be identified. Try the complete job description.</p>}
          {report.requirements.map((row, i) => (
            <div key={i} className="border-t py-3">
              <span className={row.state === "satisfied" ? "text-emerald-800 font-bold" : "text-amber-900 font-bold"}>
                {labels[row.state]}
              </span>{" "}
              · {row.required ? "Required" : "Preferred"}
              <p className="font-semibold my-1">{row.text}</p>
              {row.evidence.map((quote, j) => (
                <blockquote key={j} className="border-l-2 border-secondary pl-3 text-primary/75">
                  {quote}
                </blockquote>
              ))}
              {row.state === "missing" && <p>Only add this if you can describe a real example from your work.</p>}
              {row.state === "partial" && <p>Describe what you did personally and how you know it worked.</p>}
            </div>
          ))}
        </details>
      )}
      {!!report?.notes.length && (
        <div>
          <b>Other conditions to check</b>
          {report.notes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      )}
      {original && (
        <div className="space-y-3 border-t pt-3">
          <button type="button" className="font-extrabold underline" onClick={() => setEditing(!editing)}>
            {editing ? "Hide editor" : "Improve my resume"}
          </button>
          {editing && (
            <>
              <p>Review suggestions for accuracy. You’re editing a text copy. Your original stays unchanged.</p>
              {changes.map(({ index, before, after }) => (
                <div key={index} className="space-y-2 rounded-xl border p-3">
                  <p className="text-primary/60">{before}</p>
                  <p className="font-bold">{after}</p>
                  <button
                    type="button"
                    onClick={() => change(lines.map((line, i) => (index === i ? after : line)).join("\n"))}
                    className="rw-btn"
                  >
                    Accept rewrite
                  </button>
                </div>
              ))}
              <textarea
                aria-label="Resume draft"
                className="w-full rounded-xl border p-3"
                maxLength={20000}
                rows={12}
                value={draft}
                onChange={(e) => change(e.target.value)}
              />
              <div className="flex flex-wrap gap-4">
                <button type="button" className="underline" onClick={() => change(original)}>
                  Restore original
                </button>
                <button type="button" className="underline" disabled={!draft.trim()} onClick={download}>
                  Download text copy
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
