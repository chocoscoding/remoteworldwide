"use client";
import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { Activity, Brain, ClipboardCheck, Copy, KeyRound, Loader2, Plug, RefreshCw, Repeat, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { stickerButtonVariants } from "@/app/components/dashboard/ui/StickerButton";
import NotificationBell from "@/app/components/dashboard/notifications/NotificationBell";
import { usePlanGate } from "@/app/components/dashboard/billing/UpgradeModal";
import { BackendError, apiMessage } from "@/app/lib/api/core";
import { RESUME_ACCEPT, createResumeDocument, importLabel, importResume } from "@/app/lib/resume/api";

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
// Balanced (owner, 2026-12-19: "a perfect balance between brutalism and normal flat"): flat hairline
// cards, fields and chips, a soft lime tile on each heading and sticker buttons. The brutal moments are
// kept few: the dark server strip, and the hard shadow on a connection waiting for approval.
const panel = "space-y-4 rounded-xl border border-black/10 bg-white p-5";
const button = cn(stickerButtonVariants({ variant: "primary", size: "sm" }), "br-lime");
const subtle = cn(stickerButtonVariants({ variant: "outline", size: "sm" }), "br-lime");
const small = cn(stickerButtonVariants({ variant: "outline", size: "sm" }), "br-lime");
const field =
  "mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm font-normal text-primary outline-none transition-colors focus:border-[#222325]";
const label = "block text-[13px] font-semibold text-primary";
const note = "text-sm text-black/55";
const row = "border-t border-black/10 pt-4";
const chip = "flex-none rounded-full border border-black/10 bg-[#f6f6f6] px-2.5 py-0.5 text-[11px] font-semibold";
const lime = "border-[#222325]/15 bg-[#f4f7d4]";
const LIVE = ["review", "held", "ready", "preparing"];

function Head({ icon: Icon, children, aside }: { icon: typeof Plug; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-base font-bold text-primary">
        <span className="grid size-7 flex-none place-items-center rounded-md bg-[#f4f7d4]">
          <Icon className="size-3.5" aria-hidden />
        </span>
        {children}
      </h2>
      {aside}
    </div>
  );
}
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
  // Autopilot's CV: picked from the Resume Creator's CVs, or uploaded / dropped here, which adds it there.
  const [cv, setCv] = useState("");
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { openUpgrade } = usePlanGate();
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
  const active = data ? data.routines.filter((r) => r.active).length : 0;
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
  async function addCv(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!file || importing) return;
    setImporting(true);
    setError("");
    try {
      const imported = await importResume(file);
      const doc = await createResumeDocument({ label: importLabel(imported.fileName || file.name), content: imported.content });
      const list = await api<Resume[]>("resumes").catch(() => null);
      setDocs(Array.isArray(list) && list.some((d) => d.id === doc.id) ? list : [{ id: doc.id, label: doc.label, updatedAt: new Date().toISOString() }, ...docs]);
      setCv(doc.id);
      setMessage(doc.label + " added.");
    } catch (err) {
      // A plan refusal opens the upgrade pop-up by itself.
      if (!(err instanceof BackendError && (err.code === "plan_required" || err.status === 402))) setError(apiMessage(err));
    } finally {
      setImporting(false);
    }
  }
  function dropCv(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void addCv(e.dataTransfer.files?.[0]);
  }
  // The form is open to every plan (owner, 2026-12-19). The plan is checked when Start is pressed,
  // before the form's own checks, so a plan without routines gets the upgrade pop-up, not "fill this in".
  function gate(e: MouseEvent<HTMLButtonElement>) {
    const allowed = data?.access?.limits.routines ?? 0;
    const stop = (then: () => void) => {
      e.preventDefault();
      then();
    };
    if (!allowed) stop(() => openUpgrade({ kind: "plan", message: "Autopilot comes with Pro. Ultra can also submit for you.", requiredPlan: "pro" }));
    else if (active >= allowed)
      stop(() =>
        data?.access?.tier === "ultra"
          ? setError("All your routines are on. Pause one to start another.")
          : openUpgrade({ kind: "plan", message: "All your routines are on. Ultra runs more, and submits for you.", requiredPlan: "ultra" }),
      );
    else if (!data?.enabled) stop(() => setError("Submission is off for now. Try again later."));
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
    <div className="min-h-screen bg-[#f6f6f6] text-primary">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-black/10 bg-white/85 px-4 backdrop-blur-sm sm:px-8">
        <h1 className="truncate text-[17px] font-bold">MCP &amp; routines</h1>
        <div className="flex flex-none items-center gap-2.5">
          <Link href="/dashboard/settings/api-keys" className={cn(small, "max-sm:hidden")}>
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            API keys
          </Link>
          <button disabled={busy} className={small} onClick={() => void update()} aria-label="Refresh">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            <span className="max-sm:hidden">Refresh</span>
          </button>
          <NotificationBell />
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 md:px-6">
      {error && (
        <p role="alert" className="rounded-lg border border-[#b23c26]/20 bg-[#fdf4f2] px-4 py-3 text-sm text-[#b23c26]">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-[#f4f7d4] px-4 py-2.5 text-sm font-semibold">
          {message}
        </p>
      )}
      {!data || !setup ? (
        !error && <p className={note}>Loading…</p>
      ) : (
        <>
          {!data.enabled && (
            <p role="status" className="rounded-lg border border-black/10 bg-white px-4 py-2.5 text-sm text-black/70">
              Submission is off for now. You can still review drafts.
            </p>
          )}
          {setup.ticket && (
            <form className="space-y-4 rounded-xl bg-white p-5 br-bold br-lime" onSubmit={authorize}>
              <Head icon={Plug}>Connect {setup.ticket.label}?</Head>
              <p className={cn(note, "break-all")}>
                Only approve a request you started. It goes to <b className="text-primary">{destination(setup.ticket.callback)}</b>.
              </p>
              {setup.ticket.scopes.map((p) => (
                <label key={p} className="flex items-start gap-3 text-sm font-medium">
                  <input type="checkbox" name="scope" value={p} disabled={p === "read"} defaultChecked={p === "read"} className="mt-0.5 size-4 accent-[#222325]" />
                  {permissions[p]}
                </label>
              ))}
              {setup.ticket.scopes.includes("spend") && (
                <label className={label}>
                  Credit allowance
                  <input name="budget" type="number" min="0" max="1000" defaultValue="0" className={field} />
                </label>
              )}
              <div className="flex gap-3">
                <button disabled={busy} value="allow" className={button}>
                  Connect
                </button>
                <button disabled={busy} value="deny" className={subtle}>
                  Decline
                </button>
              </div>
            </form>
          )}
          <section className={panel}>
            <Head
              icon={Plug}
              aside={
                <Link href="/mcp" className="text-sm font-semibold underline-offset-2 hover:underline">
                  Setup guide
                </Link>
              }
            >
              Server
            </Head>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#222325] py-2 pl-4 pr-2">
              <code className="break-all font-mono text-sm text-[#e1f073]">{setup.endpoint}</code>
              <button
                className={small}
                onClick={() =>
                  navigator.clipboard
                    .writeText(setup.endpoint)
                    .then(() => setMessage("Server address copied."))
                    .catch(() => setError("Select the address and copy it manually."))
                }
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
                Copy
              </button>
            </div>
            {!setup.grants.length && <p className={note}>No assistants connected yet.</p>}
            {setup.grants.map((g) => (
              <div className={cn(row, "flex flex-wrap items-center justify-between gap-3")} key={g._id}>
                <div className="min-w-0 space-y-1.5">
                  <b className="block text-[15px]">
                    {g.label}
                    {g.keyHint ? " · " + g.keyHint : ""}
                  </b>
                  <div className="flex flex-wrap gap-1.5">
                    {g.scopes.map((p) => (
                      <span key={p} className={chip}>
                        {p}
                      </span>
                    ))}
                    <span className={cn(chip, lime)}>{g.budget} left</span>
                  </div>
                </div>
                {g.keyHint ? (
                  <Link className={small} href="/dashboard/settings/api-keys">
                    Manage key
                  </Link>
                ) : (
                  <button className={small} disabled={busy} onClick={() => void update({ id: g._id }, "revoke")}>
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </section>
          <section className={panel}>
            <Head icon={ClipboardCheck} aside={data.enabled && <span className={chip}>Up to {data.limit} a day</span>}>
              Review
            </Head>
            {!data.attempts.length && <p className={note}>Nothing to review.</p>}
            {data.attempts.some(
              (r) =>
                ["ready", "held", "review"].includes(r.state) &&
                docs.some((d) => d.id === r.cvId && Date.parse(d.updatedAt) > Date.parse(r.version)),
            ) && (
              <p className="rounded-lg border border-black/10 bg-[#fbfbf0] px-3 py-2 text-sm">
                Newer CV available. Select applications to switch.
              </p>
            )}
            {data.attempts.map((r) => {
              const review = ["review", "held"].includes(r.state);
              return (
                <article className={cn(row, "space-y-3")} key={r._id}>
                  <div className="flex items-start gap-3">
                    {(review || r.state === "ready") && (
                      <input
                        type="checkbox"
                        className="mt-1 size-4 accent-[#222325]"
                        aria-label={"Select " + r.role + " at " + r.company}
                        checked={selected.includes(r._id)}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, r._id] : selected.filter((id) => id !== r._id))}
                      />
                    )}
                    <div className="grow">
                      <b className="text-[15px]">{r.role}</b>
                      <p className="text-sm text-black/55">{r.company}</p>
                    </div>
                    <span className={cn(chip, "capitalize", review && lime)}>{r.state.replaceAll("_", " ")}</span>
                  </div>
                  {r.reason && <p className={note}>{r.reason}</p>}
                  {r.receipt && (
                    <p className="text-sm">
                      Confirmation {r.receipt} ·{" "}
                      <Link className="font-bold underline underline-offset-2" href="/dashboard/tracker">
                        Tracker
                      </Link>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-4 text-sm font-semibold underline underline-offset-2">
                    <a href={r.url} target="_blank" rel="noreferrer">
                      Employer site
                    </a>
                    <a href={"/api/agent/file/" + r._id}>CV · {new Date(r.version).toLocaleDateString()}</a>
                  </div>
                  <details open={review} className="space-y-3 text-sm">
                    <summary className="cursor-pointer text-sm font-semibold">Materials</summary>
                    <p>
                      {r.name} · {r.email}
                    </p>
                    {r.original !== r.revised && (
                      <div className="grid gap-2 md:grid-cols-2">
                        <div className="rounded-lg border border-black/10 bg-[#f6f6f6] p-3">
                          <b className={label}>Original</b>
                          <p className="mt-1">{r.original}</p>
                        </div>
                        <div className="rounded-lg border border-black/10 bg-[#fbfbf0] p-3">
                          <b className={label}>Proposed</b>
                          <p className="mt-1">{r.revised}</p>
                        </div>
                      </div>
                    )}
                    <label className={label}>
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
                      <label className={label} key={i}>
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
                  <div className="flex flex-wrap gap-2.5">
                    {review && (
                      <button disabled={busy || !data.enabled} className={button} onClick={() => decide([r], true)}>
                        Approve and submit
                      </button>
                    )}
                    {LIVE.includes(r.state) && (
                      <button disabled={busy} className={subtle} onClick={() => decide([r], false)}>
                        Skip
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            {selected.length > 0 && (
              <div className={cn(row, "flex flex-wrap gap-2.5")}>
                {!data.attempts.some((r) => r.state === "ready" && selected.includes(r._id)) && (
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
                    Approve selected ({selected.length})
                  </button>
                )}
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
                  Switch to newest CV
                </button>
              </div>
            )}
          </section>
          <section id="autopilot" className={panel + " scroll-mt-24"}>
            <Head
              icon={Repeat}
              aside={
                <span className={cn(chip, active > 0 && lime)}>
                  {active} of {data.access?.limits.routines ?? 0} on
                </span>
              }
            >
              Autopilot
            </Head>
            {data.routines.map((r) => (
              <div className={cn(row, "flex items-center justify-between gap-3")} key={r._id}>
                <div className="min-w-0">
                  <b className="text-[15px]">{r.criteria.titles.join(", ")}</b>
                  <p className="text-sm text-black/55">
                    {r.criteria.country} · {r.criteria.minScore}+ · {r.daily} a day · {r.autonomous ? "Automatic" : "Approval"}
                  </p>
                  {r.issue && <p className="text-sm font-semibold text-[#b23c26]">{r.issue}</p>}
                </div>
                <button
                  className={small}
                  disabled={busy}
                  onClick={() => void update({ action: "pause", id: r._id, paused: r.active })}
                >
                  {r.active ? "Pause" : "Resume"}
                </button>
              </div>
            ))}
            <form onSubmit={schedule} className={cn(row, "grid gap-3 sm:grid-cols-2")}>
              <label className={cn(label, "sm:col-span-2")}>
                Job titles
                <input name="roles" defaultValue={draft.role} required className={field} placeholder="Product designer, UX designer" />
              </label>
              <label className={label}>
                Country
                <input name="country" defaultValue={draft.country} pattern="[A-Za-z]{2}" placeholder="PT" required className={field} />
              </label>
              <label className={label}>
                Min. hiring score
                <input name="score" type="number" min="1" max="100" defaultValue={draft.score} required className={field} />
              </label>
              <div
                className={cn("rounded-lg", dragging && "outline-2 outline-offset-4 outline-dashed outline-[#222325]")}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={dropCv}
              >
                <label className={label} htmlFor="autopilot-cv">
                  CV
                </label>
                <div className="mt-1.5 flex gap-2">
                  <select
                    id="autopilot-cv"
                    name="cv"
                    required
                    value={cv}
                    onChange={(e) => setCv(e.target.value)}
                    className={cn(field, "mt-0 min-w-0 flex-1")}
                  >
                    <option value="">{docs.length ? "Choose a CV" : "Upload or drop a CV"}</option>
                    {docs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label} · {new Date(d.updatedAt).toLocaleDateString()}
                      </option>
                    ))}
                  </select>
                  <button type="button" className={cn(small, "h-auto")} disabled={importing} onClick={() => fileRef.current?.click()}>
                    {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Upload className="h-3.5 w-3.5" aria-hidden />}
                    {importing ? "Reading" : "Upload"}
                  </button>
                  <input ref={fileRef} type="file" accept={RESUME_ACCEPT} hidden onChange={(e) => void addCv(e.target.files?.[0])} />
                </div>
              </div>
              <label className={label}>
                CV policy
                <select className={field} name="policy">
                  <option value="unchanged">Use unchanged</option>
                  <option value="tailor">Tailor a copy</option>
                  <option value="review">Review big changes</option>
                </select>
              </label>
              <label className={label}>
                Per day
                <input name="daily" type="number" min="1" max={Math.min(data.limit, 25)} defaultValue="1" required className={field} />
              </label>
              {data.access?.tier === "ultra" && (
                <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                  <input type="checkbox" name="autonomous" className="size-4 accent-[#222325]" /> Submit automatically
                </label>
              )}
              <button className={button + " self-end"} disabled={busy || importing} onClick={gate}>
                Start routine
              </button>
            </form>
          </section>
          <section className={panel}>
            <Head icon={Brain}>Career memory</Head>
            {!data.evidence.length && <p className={note}>Nothing to approve.</p>}
            {data.evidence.map((a) => (
              <div key={a._id} className={cn(row, "space-y-2.5")}>
                <b className="text-[15px]">{a.source}</b>
                <p className="text-sm text-black/70">{a.summary}</p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {a.confirmed ? (
                    <span className={cn(chip, lime)}>Approved</span>
                  ) : (
                    <button
                      className={small}
                      onClick={() => void update({ action: "evidence", id: a._id, confirmed: true })}
                      disabled={busy}
                    >
                      Approve
                    </button>
                  )}
                  <button
                    className={small}
                    onClick={() => void update({ action: "evidence", id: a._id, confirmed: false })}
                    disabled={busy}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </section>
          <section className={panel}>
            <Head icon={Activity}>Activity</Head>
            {!data.activity.length && <p className={note}>Nothing yet.</p>}
            {data.activity.map((a) => (
              <div className={cn(row, "flex flex-wrap items-center justify-between gap-2 text-sm")} key={a._id}>
                <b className="capitalize">{a.tool.replaceAll("_", " ")}</b>
                <span className="flex items-center gap-2.5">
                  <span className={chip}>{a.status}</span>
                  <time className="text-xs text-black/45">{new Date(a.at).toLocaleString()}</time>
                </span>
              </div>
            ))}
          </section>
        </>
      )}
      </main>
    </div>
  );
}
