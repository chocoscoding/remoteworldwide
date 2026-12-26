"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { loginWithNext } from "@/app/lib/next-url";
import HiringScore from "./HiringScore";

export type Report = {
  locked?: boolean;
  score: number;
  explanation: string | null;
  hires90: number;
  lastHire: string | null;
  countries: { country: string; count: number }[];
  momentum: {
    teams?: { team: string; last30: number; previous30: number }[];
    last30: number;
    previous30: number;
    coverageSince: string | null;
  };
  repeats: { title?: string; firstSeen: string; reposts: number; jobIds: string[] }[];
  changes: { at: string; title: string; fields: string[]; before: Record<string, unknown>; after: Record<string, unknown> }[];
  fingerprint?: string;
  suggested?: number;
  reasons?: string[];
  history?: { at: string; from: number; to: number; actor: string; reason: string }[];
};
const date = (s: string) => s.slice(0, 10);
const field = "w-full rounded-md border border-gray-400 bg-white p-2";
const action = "rounded-md bg-primary px-3 py-2 text-white disabled:opacity-60";
export default function HiringProfile({ id, admin = false }: { id: string; admin?: boolean }) {
  const pathname = usePathname();
  const [report, setReport] = useState<Report | null>(null),
    [watch, setWatch] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [refresh, setRefresh] = useState(0);
  const url = "/api/hiring/" + id;
  useEffect(() => {
    const abort = new AbortController();
    const read = async (path: string) => {
      const res = await fetch(url + path, { cache: "no-store", signal: abort.signal });
      if (!res.ok) throw Error("Unavailable");
      return (await res.json()).data;
    };
    void read(admin ? "/admin" : "")
      .then(setReport)
      .catch(() => {
        if (!abort.signal.aborted) setMessage("Hiring history unavailable.");
      });
    if (!admin)
      void read("/watch")
        .then(setWatch)
        .catch(() => setWatch(null));
    return () => abort.abort();
  }, [admin, url, refresh]);
  async function send(path: string, body: object) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(url + path, {
        method: path === "/watch" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw Error(res.status === 409 ? "Score changed. Reload before saving." : "Check your details and sign-in.");
      const { data } = await res.json();
      if (path === "/watch") setWatch(data);
      setMessage(data?.published === false ? "This hire is already recorded." : "Saved.");
      setRefresh((x) => x + 1);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  if (!report)
    return (
      <p role="status" className="text-sm">
        {message || "Loading hiring record…"}
        {message && (
          <button
            type="button"
            className="underline ml-2"
            onClick={() => {
              setMessage("");
              setRefresh((x) => x + 1);
            }}
          >
            Retry
          </button>
        )}
      </p>
    );
  const r = report;
  if(r.locked) return <section id="hiring-record" className="my-3 rounded-xl border border-black/10 bg-white p-4 text-sm">
    <strong>Company Hiring Score · {r.score}/100</strong>
    {r.explanation && <p className="mt-2">{r.explanation}</p>}
    <p className="mt-2 text-primary/70">See confirmed hires, geographic history and listing changes with Pro.</p>
    <a className="mt-2 inline-block font-semibold underline" href="/pricing">Explore Pro</a>
    {watch && <button className={action} disabled={busy} onClick={()=>void send("/watch",{watch:false})}>Stop watching</button>}
  </section>;
  return (
    <section id={admin ? undefined : "hiring-record"}
      className={
        "my-3 w-full min-w-0 text-left text-sm scroll-mt-24 " +
        (admin ? "mx-auto max-w-4xl rounded-lg border bg-white p-5" : "md:col-span-2")
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {admin && <HiringScore score={r.score} />}
        <strong>Company Hiring Score{!admin && ` · ${r.score}/100`}</strong>
      </div>
      {r.explanation && <p className="mt-2">{r.explanation}</p>}
      <details className="my-3 rounded-lg bg-zinc-50 p-3" open={admin || undefined}>
        <summary className="cursor-pointer font-semibold">Hiring history</summary>
        <p className="mt-3">
          {r.lastHire
            ? r.hires90 + " confirmed hires in 90 days. Last hire " + date(r.lastHire)
            : "No confirmed hires on record."}
        </p>
        <p className="my-2">
          Countries with at least 3 confirmed hires ·{" "}
          {r.countries.map((x) => x.country + " (" + x.count + ")").join(", ") || "No public totals yet."}
        </p>
        <p>
          <b>New openings</b> {r.momentum.last30} in the last 30 days, {r.momentum.previous30} in the previous 30. History may
          be partial.
        </p>
        {r.momentum.teams?.map((t) => (
          <p key={t.team}>
            {t.team} · {t.last30} openings, previously {t.previous30}
          </p>
        ))}
        {r.repeats.map((x) => (
          <p className="mt-2" key={x.jobIds[0]}>
            {x.title && <strong>{x.title} · </strong>}First seen {date(x.firstSeen)}. Possible reposts · {x.reposts}. Reposting can reflect ongoing recruitment.
          </p>
        ))}
        {r.changes.map((x, i) => (
          <details key={i} className="mt-2 break-words">
            <summary className="cursor-pointer">
              {date(x.at)} · {x.title} · {x.fields.join(", ")}
            </summary>
            {x.fields.map((k) => (
              <p key={k}>
                {k}
                {" · " + JSON.stringify(x.before?.[k] ?? "Unknown") + " → " + JSON.stringify(x.after?.[k] ?? "Unknown")}
              </p>
            ))}
          </details>
        ))}
      </details>
      {!admin &&
        (watch === null ? (
          <a href={loginWithNext(pathname || "/companies", "company-follow")} className="underline">
            Sign in to follow score changes
          </a>
        ) : (
          <button type="button" disabled={busy} className={action} onClick={() => void send("/watch", { watch: !watch })}>
            {watch ? "Stop watching" : "Watch score"}
          </button>
        ))}
      {admin && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <form
              key={r.score}
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void send("/score", { ...Object.fromEntries(f), to: Number(f.get("to")), from: r.score });
              }}
            >
              <h3 className="font-bold">Adjust score</h3>
              {r.reasons?.length ? (
                <div className="space-y-1">
                  <p>
                    Suggested score {r.suggested}. {r.reasons.join(" ")}
                  </p>
                  <button
                    className="mr-3 underline"
                    type="button"
                    onClick={(e) => {
                      const input = e.currentTarget.form?.elements.namedItem("to");
                      if (input instanceof HTMLInputElement) input.value = String(r.suggested);
                    }}
                  >
                    Use suggestion
                  </button>
                  <button
                    type="button"
                    className="underline"
                    disabled={busy}
                    onClick={() => void send("/dismiss", { fingerprint: r.fingerprint })}
                  >
                    Dismiss
                  </button>
                </div>
              ) : (
                <p>No recommended change.</p>
              )}
              <label>
                New score
                <input required name="to" className={field} type="number" min="1" max="100" defaultValue={r.score} />
              </label>
              <input
                name="reason"
                required
                maxLength={1000}
                className={field}
                aria-label="Private reason"
                placeholder="Private reason"
              />
              <input
                name="note"
                maxLength={500}
                className={field}
                aria-label="Optional public explanation"
                placeholder="Public explanation (optional)"
              />
              <button disabled={busy} className={action}>
                Save score
              </button>
            </form>
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send("/proof", Object.fromEntries(new FormData(e.currentTarget)));
              }}
            >
              <h3 className="font-bold">Publish a verified hire</h3>
              <p>Use a unique private reference per hire. Omit candidate names.</p>
              <input required type="date" aria-label="Hire date" name="date" className={field} />
              <input
                required
                name="country"
                aria-label="Country"
                pattern="[A-Z]{2}"
                placeholder="Country code, e.g. CA"
                className={field}
              />
              <input
                required
                minLength={6}
                name="evidence"
                aria-label="Evidence"
                placeholder="Private evidence reference"
                className={field}
              />
              <button disabled={busy} className={action}>
                Confirm and publish
              </button>
            </form>
          </div>
          <details className="mt-4">
            <summary>Private changes</summary>
            {r.history?.map((h) => (
              <p key={h.at}>
                {date(h.at)} · {h.from} → {h.to} · {h.reason} · {h.actor}
              </p>
            ))}
          </details>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
