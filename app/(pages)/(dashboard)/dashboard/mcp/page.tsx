"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Copy, Plug, RefreshCw } from "lucide-react";

type Connection = { keyHint?: string; _id: string; label: string; scopes: string[]; budget: number; callback: string };
type Setup = { grants: Connection[]; ticket?: Connection; endpoint: string };
// An app's own scheme (cursor://...) has no web origin, so name it by scheme and host instead.
const destination = (callback: string) => {
  const url = new URL(callback);
  return url.origin !== "null" ? url.origin : url.protocol + (url.host ? "//" + url.host : "");
};
type Row = {
  cvId: string;
  _id: string;
  token: string;
  state: string;
  role: string;
  company: string;
  url: string;
  reason?: string;
  name: string;
  email: string;
  letter: string;
  version: string;
  answers: { question: string; answer: string }[];
  receipt?: string;
  original: string;
  revised: string;
  trackerId?: string;
};
type Status = {
  access?: {tier:string;limits:{routines:number}};
  enabled: boolean;
  limit: number;
  attempts: Row[];
  routines: {
    _id: string;
    active: boolean;
    policy: string;
    autonomous?:boolean;
    daily: number;
    criteria: { titles: string[]; country: string; minScore: number };
    issue?: string;
  }[];
  evidence: { _id: string; summary: string; source: string; confirmed: boolean }[];
  activity: { _id: string; tool: string; status: string; at: string; cost: number }[];
};
type Resume = { id: string; label: string; updatedAt: string };
const permissions: Record<string, string> = {
  read: "Read your profile, documents, jobs, contacts and applications",
  save: "Save jobs, career notes and tracker updates",
  spend: "Run research and use credits within your allowance",
  apply: "Prepare applications for your dashboard approval",
};
const panel = "rounded-2xl border border-slate-200 bg-white p-5 space-y-4";
const button =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const subtle = "inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40";
const field = "mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm";
const title = "text-lg font-bold";
async function api<T>(route: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/agent/" + route, {
    cache: "no-store",
    ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  if (!res.ok)
    throw Error(
      res.status === 409
        ? "Some items changed. Refresh to see which approvals were saved."
        : "Request failed. Check your connection and try again.",
    );
  return (await res.json()).data;
}
export default function MCPDashboard() {
  const [setup, setSetup] = useState<Setup>(),
    [data, setData] = useState<Status>(),
    [docs, setDocs] = useState<Resume[]>([]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [draft, setDraft] = useState({role:"",country:"",score:80});
  const [selected, setSelected] = useState<string[]>([]);
  const load = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const query = params.has("request") ? "?request=" + encodeURIComponent(params.get("request")!) : "";
    if(params.get("view")==="autopilot"){
      const score=Number(params.get("minScore"));
      const country=params.get("country")||"";
      setDraft({role:(params.get("role")||"").slice(0,72),country:/^[A-Z]{2}$/.test(country)?country:"",score:Number.isInteger(score)&&score>=1&&score<=100?score:80});
    }
    const [s, d, cv] = await Promise.all([
      api<Setup>("connections" + query),
      api<Status>("status"),
      api<Resume[]>("resumes").catch(() => []),
    ]);
    setSetup(s);
    setData(d);
    setSelected([]);
    setDocs(Array.isArray(cv) ? cv : []);
    if (query.includes("request=") && !s.ticket) setError("Connection request expired. Start again in your assistant.");
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void load().catch((e) => setError(e.message)), 0);
    const refresh = () => {
      if (!document.hidden) void api<Status>("status").then(setData).catch(e=>setError(e.message));
    };
    window.addEventListener("focus",refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus",refresh);
    };
  }, [load]);
  const loaded=!!data;
  useEffect(()=>{
    if(loaded && new URLSearchParams(window.location.search).get("view")==="autopilot")
      document.getElementById("autopilot")?.scrollIntoView({block:"start"});
  },[loaded]);
  async function update(body?: unknown, path = "decision") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (body) {
        const result = await api<string>(path, body);
        if (path === "consent") {
          window.location.assign(result);
          return;
        }
        setMessage(
          path === "replace"
            ? `Updated ${(result as unknown as { updated: number }).updated} applications. Review and approve the new documents.`
            : "Saved.",
        );
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }
  function authorize(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const allow = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "allow";
    void update(
      {
        request: new URLSearchParams(location.search).get("request"),
        scopes: allow ? ["read", ...f.getAll("scope")] : [],
        budget: Number(f.get("budget")),
      },
      "consent",
    );
  }
  function schedule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void update({
      action: "routine",
      settings: {
        cvId: f.get("cv"),
        policy: f.get("policy"),
        autonomous:f.get("autonomous")==="on",
        daily: Number(f.get("daily")),
        criteria: {
          titles: String(f.get("roles"))
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          country: String(f.get("country")).toUpperCase(),
          minScore: Number(f.get("score")),
        },
      },
    });
  }
  function decide(rows: Row[], approve: boolean) {
    void update({
      action: "review",
      items: rows.map((r) => ({ id: r._id, token: r.token, letter: r.letter || "", answers: r.answers, approve })),
    });
  }
  function edit(row: Row, patch: Partial<Row>) {
    setData((prev) => prev && { ...prev, attempts: prev.attempts.map((r) => (r === row ? { ...r, ...patch } : r)) });
  }
  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-7 text-primary md:px-7">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest">RemoteWorldwide MCP</p>
          <h1 className="mt-1 text-3xl font-bold">AI connections</h1>
          <Link href="/dashboard/settings/api-keys" className="inline-flex items-center gap-1 mt-2 text-sm font-semibold underline">Manage API keys ↗</Link>
        </div>
        <button disabled={busy} className={subtle} onClick={() => void update()}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </header>
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-900">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {!data || !setup ? (
        !error && <p>Loading account…</p>
      ) : (
        <>
          {setup.ticket && (
            <form className={panel + " border-2 border-primary"} onSubmit={authorize}>
              <h2 className={title}>Connect {setup.ticket.label}?</h2>
              <p className="break-all text-sm">
                Confirm you started this request and recognize the destination {destination(setup.ticket.callback)}.
              </p>
              {setup.ticket.scopes.map((p) => (
                <label key={p} className="flex gap-3">
                  <input type="checkbox" name="scope" value={p} disabled={p === "read"} defaultChecked={p === "read"} />
                  {permissions[p]}
                </label>
              ))}
              {setup.ticket.scopes.includes("spend") && (
                <label className="block text-sm">
                  Total credit allowance for this connection
                  <input name="budget" type="number" min="0" max="1000" defaultValue="0" className={field} />
                </label>
              )}
              <div className="flex gap-3">
                <button disabled={busy} value="allow" className={button}>
                  Connect assistant
                </button>
                <button disabled={busy} value="deny" className={subtle}>
                  Decline
                </button>
              </div>
            </form>
          )}
          <section className={panel}>
            <h2 className={title}>Remote server</h2>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#eff8e4] p-3">
              <code className="break-all text-sm">{setup.endpoint}</code>
              <button
                className={subtle}
                onClick={() =>
                  navigator.clipboard
                    .writeText(setup.endpoint)
                    .then(() => setMessage("Server address copied."))
                    .catch(() => setError("Select the address and copy it manually."))
                }
              >
                <Copy size={14} />
                Copy
              </button>
            </div>
            <p className="text-sm">
              Add the address in a compatible assistant and sign in here.{" "}
              <Link href="/mcp" className="underline">
                Setup guide
              </Link>
            </p>
            {!setup.grants.length && (
              <p className="flex items-center gap-2 text-sm">
                <Plug size={16} />
                No assistants connected yet.
              </p>
            )}
            {setup.grants.map((g) => (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" key={g._id}>
                <div>
                  <b>{g.label}{g.keyHint ? " · API key " + g.keyHint : ""}</b>
                  <p className="text-sm">
                    {g.scopes.join(" · ")} · {g.budget} credits remaining
                  </p>
                </div>
                {g.keyHint ? (
                  <Link className={subtle} href="/dashboard/settings/api-keys">Manage key</Link>
                ) : (
                  <button className={subtle} disabled={busy} onClick={() => void update({ id: g._id }, "revoke")}>
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </section>
          <section className={panel}>
            <h2 className={title}>Application review</h2>
            <p className="text-sm">
              {data.enabled
                ? "Up to " + data.limit + " attempts a day across all applications. Review your CV and answers before approving."
                : "Automatic submission is offline. You can still review drafts and open employer sites."}
            </p>
            {!data.attempts.length && (
              <p className="text-sm text-slate-600">Ask your assistant to prepare an application for a saved role.</p>
            )}
            {data.attempts.some(
              (r) =>
                ["ready", "held", "review"].includes(r.state) &&
                docs.some((d) => d.id === r.cvId && Date.parse(d.updatedAt) > Date.parse(r.version)),
            ) && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm">
                A newer CV is available. Queued applications keep their approved files unless you select them and replace the CV.
              </p>
            )}
            {data.attempts.map((r) => {
              const review = ["review", "held"].includes(r.state);
              return (
                <article className="space-y-3 border-t pt-4" key={r._id}>
                  <div className="flex items-start gap-3">
                    {(review || r.state === "ready") && (
                      <input
                        type="checkbox"
                        className="mt-1 size-4"
                        aria-label={"Select " + r.role + " at " + r.company}
                        checked={selected.includes(r._id)}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, r._id] : selected.filter((id) => id !== r._id))}
                      />
                    )}
                    <div className="grow">
                      <b>{r.role}</b>
                      <p>{r.company}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{r.state}</span>
                  </div>
                  {r.reason && <p className="text-sm">{r.reason}</p>}
                  {r.receipt && (
                    <p className="text-sm">
                      Employer confirmation {r.receipt} ·{" "}
                      <Link className="underline" href="/dashboard/tracker">
                        Open tracker
                      </Link>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-4 text-sm underline">
                    <a href={r.url} target="_blank" rel="noreferrer">
                      Employer site
                    </a>
                    <a href={"/api/agent/file/" + r._id}>Exact CV · {new Date(r.version).toLocaleDateString()}</a>
                  </div>
                  <details open={review} className="space-y-3 text-sm">
                    <summary className="cursor-pointer font-semibold">Application materials</summary>
                    <p>
                      {r.name} · {r.email}
                    </p>
                    {r.original !== r.revised && (
                      <div className="grid gap-2 md:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <b>Original</b>
                          <p>{r.original}</p>
                        </div>
                        <div className="rounded-xl bg-lime-50 p-3">
                          <b>Proposed</b>
                          <p>{r.revised}</p>
                        </div>
                      </div>
                    )}
                    <label className="block">
                      Cover letter
                      <textarea
                        readOnly={!review}
                        rows={4}
                        maxLength={8000}
                        className={field}
                        value={r.letter || ""}
                        onChange={(e) => edit(r, { letter: e.target.value })}
                      />
                    </label>
                    {r.answers.map((a, i) => (
                      <label className="block" key={i}>
                        {a.question}
                        <textarea
                          readOnly={!review}
                          className={field}
                          value={a.answer}
                          onChange={(e) =>
                            edit(r, { answers: r.answers.map((v, n) => (n === i ? { ...v, answer: e.target.value } : v)) })
                          }
                        />
                      </label>
                    ))}
                  </details>
                  {review && (
                    <button disabled={busy || !data.enabled} className={button} onClick={() => decide([r], true)}>
                      Approve and submit
                    </button>
                  )}{" "}
                  {["review", "ready", "preparing", "held"].includes(r.state) && (
                    <button disabled={busy} className={subtle} onClick={() => decide([r], false)}>
                      Skip
                    </button>
                  )}
                </article>
              );
            })}
            {selected.length > 0 && (
              <button
                disabled={busy || selected.length > 25}
                className={subtle}
                onClick={() =>
                  void update(
                    { items: data.attempts.filter((r) => selected.includes(r._id)).map(({ _id, token }) => ({ id: _id, token })) },
                    "replace",
                  )
                }
              >
                Replace selected CVs and hold for review
              </button>
            )}
            {selected.length > 0 && !data.attempts.some((r) => r.state === "ready" && selected.includes(r._id)) && (
              <button
                className={button}
                disabled={busy || !data.enabled || selected.length > 25}
                onClick={() =>
                  decide(
                    data.attempts.filter((r) => selected.includes(r._id)),
                    true,
                  )
                }
              >
                Approve and submit selected ({selected.length})
              </button>
            )}
          </section>
          <section id="autopilot" className={panel+" scroll-mt-24"}>
            <h2 className={title}>Autopilot</h2>
            <p className="text-sm font-semibold">{data.routines.filter(r=>r.active).length} of {data.access?.limits.routines ?? 0} active routines</p>
            {data.access?.tier!=="ultra" && <a className="text-sm underline" href="/dashboard/settings/billing">
              {data.access?.tier==="pro"?"Upgrade to Ultra for automatic submissions":"Upgrade to Pro to prepare applications for approval"}
            </a>}
            {!data.enabled && <p role="status">Automatic submissions are currently unavailable. You can still prepare a single application.</p>}
            <p className="text-sm">
              Check hourly for matching jobs. Only supported forms with a stated location match can run automatically. Each routine is
              independent of assistant access. Pause it here.
            </p>
            {data.routines.map((r) => (
              <div className="flex items-center justify-between gap-2 border-t pt-3" key={r._id}>
                <div>
                  <b>
                    {r.criteria.titles.join(", ")} · {r.active ? "Active" : "Paused"}
                  </b>
                  <p className="text-sm">
                    {r.criteria.country} · {r.criteria.minScore}+ · {r.policy} · {r.daily} per day · {r.autonomous?"Automatic":"Approval required"}
                  </p>
                  {r.issue && <p>{r.issue}</p>}
                </div>
                <button
                  className={subtle}
                  disabled={busy}
                  onClick={() => void update({ action: "pause", id: r._id, paused: r.active })}
                >
                  {r.active ? "Pause" : "Resume"}
                </button>
              </div>
            ))}
            <form onSubmit={schedule} className="grid gap-3 text-sm sm:grid-cols-2">
              <label className="sm:col-span-2">
                Job titles, separated by commas
                <input name="roles" defaultValue={draft.role} required className={field} placeholder="Product designer, UX designer" />
              </label>
              <label>
                Country code
                <input name="country" defaultValue={draft.country} pattern="[A-Za-z]{2}" placeholder="PT" required className={field} />
              </label>
              <label>
                Minimum hiring score
                <input name="score" type="number" min="1" max="100" defaultValue={draft.score} required className={field} />
              </label>
              <label>
                Resume Creator CV
                <select name="cv" required className={field}>
                  <option value="">Choose a CV</option>
                  {docs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label} · {new Date(d.updatedAt).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                CV policy
                <select className={field} name="policy">
                  <option value="unchanged">Use unchanged</option>
                  <option value="tailor">Tailor a copy with approved achievements</option>
                  <option value="review">Review substantial changes</option>
                </select>
              </label>
              <label>
                Daily limit
                <input name="daily" type="number" min="1" max={Math.min(data.limit, 25)} defaultValue="1" required className={field} />
              </label>
              {data.access?.tier==="ultra" && <label className="sm:col-span-2 flex gap-2">
                <input type="checkbox" name="autonomous" /> Submit matching applications automatically within my limits
              </label>}
              <button className={button + " self-end"} disabled={busy || !docs.length || !data.enabled || !data.access?.limits.routines || data.routines.filter(r=>r.active).length>=data.access.limits.routines}>
                Start routine
              </button>
            </form>
            {!docs.length && (
              <Link className="text-sm underline" href="/dashboard/resume">
                Open Resume Creator to check your CV library
              </Link>
            )}
          </section>
          <section className={panel}>
            <h2 className={title}>Career Memory</h2>
            <p className="text-sm">Confirm only work you can share. Approved achievements can appear in tailored applications.</p>
            {data.evidence.map((a) => (
              <div key={a._id} className="space-y-2 border-t pt-3">
                <b>{a.source}</b>
                <p>{a.summary}</p>
                {a.confirmed ? (
                  <span>Approved </span>
                ) : (
                  <button
                    className={button}
                    onClick={() => void update({ action: "evidence", id: a._id, confirmed: true })}
                    disabled={busy}
                  >
                    Approve
                  </button>
                )}{" "}
                <button
                  className={subtle}
                  onClick={() => void update({ action: "evidence", id: a._id, confirmed: false })}
                  disabled={busy}
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
          <section className={panel}>
            <h2 className={title}>Recent activity</h2>
            <p className="text-sm">Credit amounts are maximum reservations. Check billing for actual charges.</p>
            {data.activity.map((a) => (
              <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm" key={a._id}>
                <b>{a.tool.replaceAll("_", " ")}</b>
                <span>
                  {a.status} · up to {a.cost} credits
                </span>
                <time>{new Date(a.at).toLocaleString()}</time>
              </div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
