"use client";
import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import * as Sheet from "@radix-ui/react-dialog";
import { ChevronDown, Copy, KeyRound, Loader2, Minus, Plus, RefreshCw, Repeat, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { stickerButtonVariants } from "@/app/components/dashboard/ui/StickerButton";
import NotificationBell from "@/app/components/dashboard/notifications/NotificationBell";
import { usePlanGate } from "@/app/components/dashboard/billing/UpgradeModal";
import { BackendError, apiMessage } from "@/app/lib/api/core";
import { countries } from "@/app/lib/jobs/locationChoice";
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
  access?: { tier: string; limits: { routines: number } };
  enabled: boolean;
  limit: number;
  attempts: Row[];
  routines: {
    _id: string;
    active: boolean;
    policy: string;
    autonomous?: boolean;
    daily: number;
    criteria: { titles: string[]; country: string; minScore: number };
    issue?: string;
  }[];
  evidence: { _id: string; summary: string; source: string; confirmed: boolean }[];
  activity: { _id: string; tool: string; status: string; at: string; cost: number }[];
};
type Resume = { id: string; label: string; updatedAt: string };
type Tab = "review" | "auto" | "memory";
const permissions: Record<string, string> = {
  read: "Read your profile, documents, jobs, contacts and applications",
  save: "Save jobs, career notes and tracker updates",
  spend: "Run research and use credits within your allowance",
  apply: "Prepare applications for your dashboard approval",
};
// Direction A of the 2026-12-20 redesign canvas: summary tiles, one tabbed card and a side rail.
// The balance (owner): hairline cards and chips, one lime tile, one dark server card, and the
// hard shadow kept for the connection waiting for approval.
const OUTLINE = cn(stickerButtonVariants({ variant: "outline", size: "sm" }), "br-lime");
const PRIMARY = cn(stickerButtonVariants({ variant: "primary", size: "sm" }), "br-lime");
const card = "rounded-[14px] border border-black/10 bg-white";
const field =
  "mt-1.5 h-10 w-full rounded-[10px] border border-black/15 bg-white px-3 text-sm font-normal text-primary outline-none transition-colors focus:border-[#222325]";
const area =
  "mt-1.5 w-full resize-y rounded-[10px] border border-black/15 bg-white px-3 py-2.5 text-[13px] font-normal leading-relaxed text-primary outline-none transition-colors focus:border-[#222325]";
const label = "block text-[13px] font-bold text-primary";
const muted = "text-[13px] text-[#66676b]";
const pill = "flex-none rounded-full px-2.5 py-0.5 text-xs font-bold";
const LIVE = ["review", "held", "ready", "preparing"];
const STATES: Record<string, string> = {
  review: "Needs review",
  held: "On hold",
  ready: "Ready",
  preparing: "Preparing",
  submitted: "Submitted",
};
const POLICIES = [
  ["unchanged", "As it is"],
  ["tailor", "Tailor a copy"],
  ["review", "Ask on big changes"],
] as const;
const ACTIVITY: Record<string, [string, string]> = {
  complete: ["Done", "bg-[#9aab12]"],
  started: ["Running", "bg-black/25"],
  check: ["Needs a look", "bg-[#b23c26]"],
};
const sentence = (s: string) => {
  const t = s.replaceAll("_", " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const stateChip = (state: string) =>
  ["review", "held"].includes(state)
    ? "border border-[#9aab12]/35 bg-[#f4f7d4]"
    : ["ready", "preparing"].includes(state)
      ? "border border-black/10 bg-[#f3f3f3]"
      : "border border-black/12 bg-white text-black/65";
function ago(at: string) {
  const s = (Date.now() - Date.parse(at)) / 1000;
  if (!(s >= 0)) return new Date(at).toLocaleDateString();
  if (s < 60) return "Now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 172800) return "Yesterday";
  return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
/** A pill switch in the brand's lime and ink. */
function Switch({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-6 w-10 flex-none cursor-pointer rounded-full border border-[#222325] p-[2px] transition-colors disabled:cursor-wait disabled:opacity-50",
        on ? "justify-end bg-[#e1f073]" : "justify-start bg-white",
      )}>
      <span className="block size-[18px] rounded-full bg-[#222325]" />
    </button>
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
  const [tab, setTab] = useState<Tab>("review");
  const [open, setOpen] = useState<string>();
  const [selected, setSelected] = useState<string[]>([]);
  const [allActivity, setAllActivity] = useState(false);
  // The new routine sheet. Its CV is picked from the Resume Creator's CVs, or uploaded / dropped here, which adds it there.
  const [sheet, setSheet] = useState(false),
    [titles, setTitles] = useState<string[]>([]),
    [titleInput, setTitleInput] = useState(""),
    [country, setCountry] = useState(""),
    [score, setScore] = useState(80),
    [policy, setPolicy] = useState("unchanged"),
    [daily, setDaily] = useState(1),
    [autonomous, setAutonomous] = useState(false),
    [cv, setCv] = useState(""),
    [sheetError, setSheetError] = useState("");
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { openUpgrade } = usePlanGate();
  const load = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const query = params.has("request") ? "?request=" + encodeURIComponent(params.get("request")!) : "";
    const [s, d, list] = await Promise.all([
      api<Setup>("connections" + query),
      api<Status>("status"),
      api<Resume[]>("resumes").catch(() => []),
    ]);
    setSetup(s);
    setData(d);
    setSelected([]);
    setDocs(Array.isArray(list) ? list : []);
    if (query.includes("request=") && !s.ticket) setError("Connection request expired. Start again in your assistant.");
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      // A link from Agent (?view=autopilot&role=…) opens a new routine with its choices filled in.
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "autopilot") {
        const min = Number(params.get("minScore"));
        const code = params.get("country") || "";
        const role = (params.get("role") || "").slice(0, 72).trim();
        setTab("auto");
        setTitles(role ? [role] : []);
        setCountry(/^[A-Z]{2}$/.test(code) ? code : "");
        setScore(Number.isInteger(min) && min >= 1 && min <= 100 ? min : 80);
        setSheet(true);
      }
      void load().catch((e) => setError(e.message));
    }, 0);
    const refresh = () => {
      if (!document.hidden) void api<Status>("status").then(setData).catch((e) => setError(e.message));
    };
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);
  const active = data ? data.routines.filter((r) => r.active).length : 0;
  const allowed = data?.access?.limits.routines ?? 0;
  async function update(body?: unknown, path = "decision") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (body) {
        const result = await api<string>(path, body);
        if (path === "consent") {
          window.location.assign(result);
          return true;
        }
        setMessage(
          path === "replace"
            ? `Updated ${(result as unknown as { updated: number }).updated} applications. Review and approve the new documents.`
            : "Saved.",
        );
      }
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes.");
      return false;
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
  // The upgrade pop-up is a dialog of its own, so the sheet closes first; its choices are kept.
  function upgrade(message: string, requiredPlan: "pro" | "ultra") {
    setSheet(false);
    openUpgrade({ kind: "plan", message, requiredPlan });
  }
  async function addCv(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!file || importing) return;
    setImporting(true);
    setError("");
    setSheetError("");
    try {
      const imported = await importResume(file);
      const doc = await createResumeDocument({ label: importLabel(imported.fileName || file.name), content: imported.content });
      const list = await api<Resume[]>("resumes").catch(() => null);
      setDocs(Array.isArray(list) && list.some((d) => d.id === doc.id) ? list : [{ id: doc.id, label: doc.label, updatedAt: new Date().toISOString() }, ...docs]);
      setCv(doc.id);
    } catch (err) {
      // A plan refusal opens the upgrade pop-up by itself.
      if (err instanceof BackendError && (err.code === "plan_required" || err.status === 402)) setSheet(false);
      else setSheetError(apiMessage(err));
    } finally {
      setImporting(false);
    }
  }
  function dropCv(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    void addCv(e.dataTransfer.files?.[0]);
  }
  function addTitles(text: string) {
    const next = [...titles];
    for (const t of text.split(",").map((t) => t.trim().slice(0, 72)))
      if (t && next.length < 10 && !next.some((n) => n.toLowerCase() === t.toLowerCase())) next.push(t);
    setTitles(next);
    setTitleInput("");
    return next;
  }
  function titleKey(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && titleInput.trim()) {
      e.preventDefault();
      addTitles(titleInput);
    }
    if (e.key === "Backspace" && !titleInput && titles.length) setTitles(titles.slice(0, -1));
  }
  function newRoutine() {
    setSheetError("");
    setSheet(true);
  }
  // Every plan can fill the form (owner, 2026-12-19). The plan is checked when Start is pressed, first.
  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSheetError("");
    if (!allowed) return upgrade("Autopilot comes with Pro. Ultra can also submit for you.", "pro");
    if (active >= allowed)
      return data?.access?.tier === "ultra"
        ? setSheetError("All your routines are on. Pause one to start another.")
        : upgrade("All your routines are on. Ultra runs more, and submits for you.", "ultra");
    if (!data?.enabled) return setSheetError("Submission is off for now. Try again later.");
    const roles = titleInput.trim() ? addTitles(titleInput) : titles;
    if (!roles.length) return setSheetError("Add at least one job title.");
    if (!/^[A-Z]{2}$/.test(country)) return setSheetError("Choose a country.");
    if (!cv) return setSheetError("Choose or upload a CV.");
    const saved = await update({
      action: "routine",
      settings: {
        cvId: cv,
        policy,
        autonomous: data.access?.tier === "ultra" && autonomous,
        daily,
        criteria: { titles: roles, country, minScore: score },
      },
    });
    if (saved) {
      setSheet(false);
      setTitles([]);
      setTitleInput("");
      setTab("auto");
    }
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
  const toReview = data ? data.attempts.filter((r) => ["review", "held"].includes(r.state)) : [];
  const memoryLeft = data ? data.evidence.filter((a) => !a.confirmed).length : 0;
  const expanded = open ?? toReview[0]?._id;
  const maxDaily = Math.max(1, Math.min(data?.limit || 1, 25));
  const newerCv =
    !!data &&
    data.attempts.some(
      (r) =>
        ["ready", "held", "review"].includes(r.state) &&
        docs.some((d) => d.id === r.cvId && Date.parse(d.updatedAt) > Date.parse(r.version)),
    );
  const tiles: { id?: Tab; label: string; value: string; sub: string; lime?: boolean }[] = [
    { id: "review", label: "To review", value: String(toReview.length), sub: "Waiting on you", lime: true },
    { id: "auto", label: "Autopilot", value: `${active} of ${allowed}`, sub: "Routines on" },
    { id: "memory", label: "Career memory", value: String(memoryLeft), sub: "To approve" },
    { label: "Assistants", value: String(setup?.grants.length ?? 0), sub: "Connected" },
  ];
  const tabs: [Tab, string, number][] = [
    ["review", "Review", toReview.length],
    ["auto", "Autopilot", 0],
    ["memory", "Career memory", memoryLeft],
  ];
  return (
    <div className="min-h-screen bg-[#f6f6f6] text-primary">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-black/10 bg-white/85 px-4 backdrop-blur-sm sm:px-8">
        <h1 className="truncate text-[17px] font-bold">MCP &amp; routines</h1>
        <div className="flex flex-none items-center gap-2.5">
          <Link href="/dashboard/settings/api-keys" className={cn(OUTLINE, "max-sm:hidden")}>
            <KeyRound className="h-3.5 w-3.5" aria-hidden />
            API keys
          </Link>
          <button disabled={busy} className={OUTLINE} onClick={() => void update()} aria-label="Refresh">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            <span className="max-sm:hidden">Refresh</span>
          </button>
          <NotificationBell />
        </div>
      </header>
      <main className="mx-auto max-w-[1180px] space-y-5 px-4 py-6 md:px-7">
        {error && !sheet && (
          <p role="alert" className="rounded-[10px] border border-[#b23c26]/20 bg-[#fdf4f2] px-4 py-3 text-sm text-[#b23c26]">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-[10px] bg-[#f4f7d4] px-4 py-2.5 text-sm font-semibold">
            {message}
          </p>
        )}
        {!data || !setup ? (
          !error && (
            <p className={cn(muted, "inline-flex items-center gap-2")} role="status">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading…
            </p>
          )
        ) : (
          <>
            {!data.enabled && (
              <p role="status" className="rounded-[10px] border border-black/10 bg-white px-4 py-2.5 text-sm text-black/70">
                Submission is off for now. You can still review drafts.
              </p>
            )}
            {setup.ticket && (
              <form className="space-y-4 rounded-[14px] bg-white p-5 br-bold br-lime" onSubmit={authorize}>
                <h2 className="text-base font-bold">Connect {setup.ticket.label}?</h2>
                <p className={cn(muted, "break-all")}>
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
                    <input name="budget" type="number" min="0" max="1000" defaultValue="0" className={cn(field, "max-w-40")} />
                  </label>
                )}
                <div className="flex gap-3">
                  <button disabled={busy} value="allow" className={PRIMARY}>
                    Connect
                  </button>
                  <button disabled={busy} value="deny" className={OUTLINE}>
                    Decline
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => (t.id ? setTab(t.id) : document.getElementById("assistants")?.scrollIntoView({ block: "center" }))}
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 rounded-xl px-4 py-3.5 text-left transition-colors",
                    t.lime ? "bg-[#e1f073]" : "border bg-white",
                    !t.lime && (tab === t.id ? "border-[#222325]" : "border-black/10 hover:border-black/30"),
                  )}>
                  <span className="text-xs font-bold">{t.label}</span>
                  <span className="text-[28px] font-extrabold leading-tight tracking-tight">{t.value}</span>
                  <span className={cn("text-xs font-medium", t.lime ? "text-primary/75" : "text-[#66676b]")}>{t.sub}</span>
                </button>
              ))}
            </div>

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
              <section className={cn(card, "overflow-hidden")}>
                <div role="tablist" aria-label="MCP and routines" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-black/[.08] px-4">
                  {tabs.map(([id, name, count]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className={cn(
                        "-mb-px inline-flex h-12 flex-none cursor-pointer items-center gap-2 border-b-2 px-2.5 text-sm font-bold transition-colors",
                        tab === id ? "border-[#222325] text-primary" : "border-transparent text-[#77787c] hover:text-primary",
                      )}>
                      {name}
                      {count > 0 && (
                        <span
                          className={cn(
                            "inline-grid h-[18px] min-w-[18px] place-items-center rounded-full px-1.5 text-[11px] font-extrabold",
                            tab === id ? "bg-[#222325] text-white" : "bg-[#efefef] text-[#55565a]",
                          )}>
                          {count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {tab === "review" && (
                  <div role="tabpanel" aria-label="Review">
                    {data.attempts.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/[.06] px-5 py-3">
                        <span className={muted}>{selected.length ? selected.length + " selected" : "Select applications to approve or update them together"}</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {newerCv && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[.08] bg-[#fbfbf0] px-2.5 py-1 text-xs font-semibold">
                              <span className="size-1.5 rounded-full bg-[#9aab12]" />
                              Newer CV available
                            </span>
                          )}
                          <button
                            className={OUTLINE}
                            disabled={busy || !selected.length || selected.length > 25}
                            onClick={() =>
                              void update(
                                { items: data.attempts.filter((r) => selected.includes(r._id)).map(({ _id, token }) => ({ id: _id, token })) },
                                "replace",
                              )
                            }>
                            Switch to newest CV
                          </button>
                          <button
                            className={PRIMARY}
                            disabled={
                              busy ||
                              !data.enabled ||
                              !selected.length ||
                              selected.length > 25 ||
                              data.attempts.some((r) => r.state === "ready" && selected.includes(r._id))
                            }
                            onClick={() =>
                              decide(
                                data.attempts.filter((r) => selected.includes(r._id)),
                                true,
                              )
                            }>
                            Approve selected
                          </button>
                        </div>
                      </div>
                    )}
                    {!data.attempts.length && <p className={cn(muted, "px-5 py-10 text-center")}>Nothing to review. Autopilot and your assistants put applications here.</p>}
                    {data.attempts.map((r) => {
                      const review = ["review", "held"].includes(r.state);
                      const isOpen = review && expanded === r._id;
                      return (
                        <article key={r._id} className="border-b border-black/[.06] last:border-b-0">
                          <div className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[#fafafa]">
                            <input
                              type="checkbox"
                              className="size-4 flex-none accent-[#222325] disabled:opacity-30"
                              aria-label={"Select " + r.role + " at " + r.company}
                              disabled={!(review || r.state === "ready")}
                              checked={selected.includes(r._id)}
                              onChange={(e) => setSelected(e.target.checked ? [...selected, r._id] : selected.filter((id) => id !== r._id))}
                            />
                            <span className="grid size-9 flex-none place-items-center rounded-[9px] bg-[#f1f1f1] text-sm font-extrabold">
                              {(r.company || r.role || "?").charAt(0).toUpperCase()}
                            </span>
                            <button
                              type="button"
                              disabled={!review}
                              aria-expanded={review ? isOpen : undefined}
                              onClick={() => setOpen(isOpen ? "" : r._id)}
                              className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-0.5 text-left disabled:cursor-default">
                              <b className="w-full truncate text-[15px]">{r.role}</b>
                              <span className={muted}>{r.company}</span>
                            </button>
                            <span className={cn(pill, stateChip(r.state))}>{STATES[r.state] || sentence(r.state)}</span>
                            <button
                              type="button"
                              disabled={!review}
                              aria-label={(isOpen ? "Hide" : "Show") + " materials for " + r.role}
                              onClick={() => setOpen(isOpen ? "" : r._id)}
                              className="grid size-7 flex-none cursor-pointer place-items-center rounded-md hover:bg-black/5 disabled:invisible">
                              <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} aria-hidden />
                            </button>
                          </div>
                          {(r.reason || r.receipt) && (
                            <div className={cn(muted, "-mt-1.5 space-y-1 pb-3.5 pl-[84px] pr-5")}>
                              {r.reason && <p>{r.reason}</p>}
                              {r.receipt && (
                                <p>
                                  Confirmation {r.receipt} ·{" "}
                                  <Link className="font-bold text-primary underline underline-offset-2" href="/dashboard/tracker">
                                    Tracker
                                  </Link>
                                </p>
                              )}
                            </div>
                          )}
                          {isOpen && (
                            <div className="space-y-3.5 px-5 pb-5 sm:pl-[84px]">
                              {r.original !== r.revised && (
                                <div className="grid gap-2.5 md:grid-cols-2">
                                  <div className="rounded-[10px] border border-black/[.08] bg-[#f8f8f8] px-3 py-2.5">
                                    <b className="text-[11px] font-bold text-[#66676b]">CV now</b>
                                    <p className="mt-1 text-[13px] leading-relaxed">{r.original}</p>
                                  </div>
                                  <div className="rounded-[10px] border border-[#9aab12]/35 bg-[#fbfcef] px-3 py-2.5">
                                    <b className="text-[11px] font-bold text-[#5d6a00]">Proposed</b>
                                    <p className="mt-1 text-[13px] leading-relaxed">{r.revised}</p>
                                  </div>
                                </div>
                              )}
                              <label className={label}>
                                Cover letter
                                <textarea rows={4} maxLength={8000} className={area} value={r.letter || ""} onChange={(e) => edit(r, { letter: e.target.value })} />
                              </label>
                              {r.answers.map((a, i) => (
                                <label className={label} key={i}>
                                  {a.question}
                                  <textarea
                                    rows={2}
                                    className={area}
                                    value={a.answer}
                                    onChange={(e) => edit(r, { answers: r.answers.map((v, n) => (n === i ? { ...v, answer: e.target.value } : v)) })}
                                  />
                                </label>
                              ))}
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                                <a className="text-[13px] font-bold underline-offset-2 hover:underline" href={r.url} target="_blank" rel="noreferrer">
                                  Employer site
                                </a>
                                <a className="text-[13px] font-bold underline-offset-2 hover:underline" href={"/api/agent/file/" + r._id}>
                                  CV · {new Date(r.version).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                                </a>
                                <span className={cn(muted, "max-sm:w-full")}>
                                  {r.name} · {r.email}
                                </span>
                                <span className="flex-1" />
                                <button disabled={busy} className={OUTLINE} onClick={() => decide([r], false)}>
                                  Skip
                                </button>
                                <button disabled={busy || !data.enabled} className={PRIMARY} onClick={() => decide([r], true)}>
                                  Approve and submit
                                </button>
                              </div>
                            </div>
                          )}
                          {!review && LIVE.includes(r.state) && (
                            <div className="-mt-1.5 pb-3.5 pl-[84px] pr-5">
                              <button disabled={busy} className="text-[13px] font-bold text-[#66676b] hover:text-primary" onClick={() => decide([r], false)}>
                                Skip
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                {tab === "auto" && (
                  <div role="tabpanel" aria-label="Autopilot">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-black/[.06] px-5 py-4">
                      <span className={muted}>Finds matching jobs every day and drafts the applications.</span>
                      <button type="button" className={PRIMARY} onClick={newRoutine}>
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                        New routine
                      </button>
                    </div>
                    {!data.routines.length && <p className={cn(muted, "px-5 py-10 text-center")}>No routines yet.</p>}
                    {data.routines.map((r) => (
                      <div key={r._id} className="flex items-center gap-3.5 border-b border-black/[.06] px-5 py-4 last:border-b-0">
                        <span className="grid size-9 flex-none place-items-center rounded-[9px] bg-[#f4f7d4]">
                          <Repeat className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <b className="text-[15px]">{r.criteria.titles.join(", ")}</b>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              countries.find(([code]) => code === r.criteria.country)?.[1] || r.criteria.country,
                              r.criteria.minScore + "+ match",
                              r.daily + " a day",
                              r.autonomous ? "Submits for you" : "You approve",
                            ].map((m) => (
                              <span key={m} className="rounded-full bg-[#f3f3f3] px-2.5 py-0.5 text-xs font-semibold">
                                {m}
                              </span>
                            ))}
                          </div>
                          {r.issue && <p className="text-[13px] font-semibold text-[#b23c26]">{r.issue}</p>}
                        </div>
                        <span className="text-xs font-bold text-[#66676b] max-sm:hidden">{r.active ? "On" : "Paused"}</span>
                        <Switch
                          on={r.active}
                          disabled={busy}
                          label={"Routine for " + r.criteria.titles.join(", ")}
                          onClick={() => void update({ action: "pause", id: r._id, paused: r.active })}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {tab === "memory" && (
                  <div role="tabpanel" aria-label="Career memory">
                    <p className={cn(muted, "border-b border-black/[.06] px-5 py-4")}>Things your assistants learned about you. Only approved notes are used.</p>
                    {!data.evidence.length && <p className={cn(muted, "px-5 py-10 text-center")}>Nothing to approve.</p>}
                    {data.evidence.map((a) => (
                      <div key={a._id} className="flex flex-wrap items-start gap-3.5 border-b border-black/[.06] px-5 py-4 last:border-b-0 sm:flex-nowrap">
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="text-xs font-bold text-[#66676b]">{a.source}</span>
                          <p className="text-sm leading-relaxed">{a.summary}</p>
                        </div>
                        <div className="flex flex-none items-center gap-1.5">
                          {a.confirmed ? (
                            <span className={cn(pill, "bg-[#f4f7d4]")}>Approved</span>
                          ) : (
                            <button className={OUTLINE} disabled={busy} onClick={() => void update({ action: "evidence", id: a._id, confirmed: true })}>
                              Approve
                            </button>
                          )}
                          <button
                            className="h-8 rounded-lg px-2.5 text-xs font-bold text-[#66676b] hover:text-primary disabled:opacity-50"
                            disabled={busy}
                            onClick={() => void update({ action: "evidence", id: a._id, confirmed: false })}>
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <aside className="space-y-4">
                <section className="space-y-3 rounded-[14px] bg-[#222325] p-[18px] text-white">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[15px] font-extrabold">Your MCP server</h2>
                    <Link href="/mcp" className="text-xs font-bold text-[#e1f073] underline-offset-2 hover:underline">
                      Setup guide
                    </Link>
                  </div>
                  <div className="flex items-center gap-2 rounded-[10px] bg-[#2f3034] py-1.5 pl-3 pr-1.5">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#e1f073]">{setup.endpoint}</code>
                    <button
                      className={cn(stickerButtonVariants({ variant: "secondary", size: "sm" }), "br-white")}
                      onClick={() =>
                        navigator.clipboard
                          .writeText(setup.endpoint)
                          .then(() => setMessage("Server address copied."))
                          .catch(() => setError("Select the address and copy it manually."))
                      }>
                      <Copy className="h-3.5 w-3.5" aria-hidden />
                      Copy
                    </button>
                  </div>
                  <p className="text-xs text-white/70">Paste it into Claude, Cursor or any MCP app.</p>
                </section>

                <section id="assistants" className={cn(card, "py-1.5")}>
                  <h2 className="px-[18px] pb-1.5 pt-3 text-[15px] font-extrabold">Assistants</h2>
                  {!setup.grants.length && <p className={cn(muted, "px-[18px] pb-3")}>None connected yet.</p>}
                  {setup.grants.map((g) => (
                    <div key={g._id} className="flex items-center gap-2.5 border-t border-black/[.06] px-[18px] py-2.5 first-of-type:border-t-0">
                      <span className={cn("grid size-8 flex-none place-items-center rounded-lg font-extrabold", g.keyHint ? "bg-[#f1f1f1]" : "bg-[#f4f7d4]")}>
                        {g.label.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <b className="block truncate text-sm">
                          {g.label}
                          {g.keyHint ? " · key " + g.keyHint : ""}
                        </b>
                        <span className="text-xs text-[#66676b]">
                          {g.scopes.map(sentence).join(", ")}
                          {g.scopes.includes("spend") ? " · " + g.budget + " left" : ""}
                        </span>
                      </div>
                      {g.keyHint ? (
                        <Link className={OUTLINE} href="/dashboard/settings/api-keys">
                          Manage key
                        </Link>
                      ) : (
                        <button className={OUTLINE} disabled={busy} onClick={() => void update({ id: g._id }, "revoke")}>
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </section>

                <section className={cn(card, "pb-2.5 pt-1.5")}>
                  <h2 className="px-[18px] pb-1.5 pt-3 text-[15px] font-extrabold">Activity</h2>
                  {!data.activity.length && <p className={cn(muted, "px-[18px] pb-1")}>Nothing yet.</p>}
                  {data.activity.slice(0, allActivity ? undefined : 6).map((a) => {
                    const [state, dot] = ACTIVITY[a.status] || [sentence(a.status), "bg-black/25"];
                    return (
                      <div key={a._id} className="flex items-center gap-2.5 px-[18px] py-2" title={state + " · " + new Date(a.at).toLocaleString()}>
                        <span className={cn("size-2 flex-none rounded-full", dot)} aria-hidden />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                          {sentence(a.tool)}
                          <span className="sr-only">, {state}</span>
                        </span>
                        <time className="flex-none text-xs text-[#77787c]" dateTime={a.at}>
                          {ago(a.at)}
                        </time>
                      </div>
                    );
                  })}
                  {data.activity.length > 6 && (
                    <button type="button" className="px-[18px] pt-1.5 text-xs font-bold underline-offset-2 hover:underline" onClick={() => setAllActivity(!allActivity)}>
                      {allActivity ? "Show less" : "Show all"}
                    </button>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
      </main>

      <Sheet.Root open={sheet} onOpenChange={setSheet}>
        <Sheet.Portal>
          <Sheet.Overlay className="fixed inset-0 z-50 bg-[#222325]/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <Sheet.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col border-l border-black/10 bg-white text-primary shadow-2xl outline-none duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right">
            <form onSubmit={(e) => void start(e)} className="flex min-h-0 flex-1 flex-col" noValidate>
              <div className="flex items-center justify-between gap-3 border-b border-black/[.08] px-6 py-5">
                <Sheet.Title className="text-xl font-extrabold">New routine</Sheet.Title>
                <Sheet.Description className="sr-only">Pick the roles, a country and the CV this routine applies with.</Sheet.Description>
                <Sheet.Close aria-label="Close" className="grid size-8 cursor-pointer place-items-center rounded-lg bg-white br-plain-press">
                  <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
                </Sheet.Close>
              </div>
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {(sheetError || error) && (
                  <p role="alert" className="rounded-[10px] border border-[#b23c26]/20 bg-[#fdf4f2] px-3.5 py-2.5 text-sm text-[#b23c26]">
                    {sheetError || error}
                  </p>
                )}
                <div>
                  <label className={label} htmlFor="routine-titles">
                    Job titles
                  </label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-[10px] border border-black/15 px-2 py-1.5 focus-within:border-[#222325]">
                    {titles.map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 rounded-[7px] bg-[#f4f7d4] py-1 pl-2.5 pr-1 text-[13px] font-semibold">
                        {t}
                        <button
                          type="button"
                          aria-label={"Remove " + t}
                          className="grid size-5 cursor-pointer place-items-center rounded hover:bg-black/10"
                          onClick={() => setTitles(titles.filter((x) => x !== t))}>
                          <X className="h-3 w-3" strokeWidth={2.5} aria-hidden />
                        </button>
                      </span>
                    ))}
                    <input
                      id="routine-titles"
                      value={titleInput}
                      maxLength={200}
                      onChange={(e) => setTitleInput(e.target.value)}
                      onKeyDown={titleKey}
                      onBlur={() => titleInput.trim() && addTitles(titleInput)}
                      placeholder={titles.length ? "Add another" : "Product designer, UX designer"}
                      className="h-7 min-w-[140px] flex-1 border-0 bg-transparent px-1 text-sm outline-none"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>
                    Country
                    <select value={country} onChange={(e) => setCountry(e.target.value)} className={cn(field, "cursor-pointer")}>
                      <option value="">Choose a country</option>
                      {countries.map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className={cn(label, "flex justify-between")}>
                      Lowest match <span className="font-extrabold">{score}+</span>
                    </span>
                    <Slider className="mt-3" min={1} max={100} step={1} value={[score]} onValueChange={([v]) => setScore(v)} thumbLabel="Lowest match" />
                  </div>
                </div>
                <div className="space-y-2">
                  <span className={label}>CV</span>
                  <div role="radiogroup" aria-label="CV" className="space-y-2">
                    {docs.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        role="radio"
                        aria-checked={cv === d.id}
                        onClick={() => setCv(d.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-3 text-left transition-colors",
                          cv === d.id ? "border-[#222325] bg-[#fbfcef]" : "border-black/12 hover:border-black/30",
                        )}>
                        <span className={cn("size-4 flex-none rounded-full", cv === d.id ? "border-[5px] border-[#222325]" : "border-[1.5px] border-black/30")} />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-sm">{d.label}</b>
                          <span className="text-xs text-[#66676b]">
                            Updated {new Date(d.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={dropCv}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-[10px] border-[1.5px] border-dashed px-3.5 py-3.5 text-left transition-colors disabled:cursor-wait",
                      dragging ? "border-[#222325] bg-[#fbfcef]" : "border-black/25 bg-[#fafafa] hover:border-black/45",
                    )}>
                    {importing ? <Loader2 className="h-[18px] w-[18px] flex-none animate-spin" aria-hidden /> : <Upload className="h-[18px] w-[18px] flex-none" aria-hidden />}
                    <span>
                      <b className="block text-[13px]">{importing ? "Reading your CV…" : "Drop a CV here, or upload"}</b>
                      <span className="text-xs text-[#66676b]">PDF or Word. It&apos;s added to Resume creator too.</span>
                    </span>
                  </button>
                  <input ref={fileRef} type="file" accept={RESUME_ACCEPT} hidden onChange={(e) => void addCv(e.target.files?.[0])} />
                </div>
                <div className="space-y-2">
                  <span className={label}>Use the CV</span>
                  <div role="radiogroup" aria-label="Use the CV" className="grid grid-cols-3 gap-1 rounded-[10px] bg-[#f3f3f3] p-1">
                    {POLICIES.map(([id, name]) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={policy === id}
                        onClick={() => setPolicy(id)}
                        className={cn(
                          "h-9 cursor-pointer rounded-[7px] px-1 text-xs font-bold transition-colors",
                          policy === id ? "bg-white ring-1 ring-[#222325]" : "text-[#55565a] hover:text-primary",
                        )}>
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className={label}>Applications a day</span>
                  <span className="flex items-center overflow-hidden rounded-[10px] border border-black/15">
                    <button type="button" aria-label="Fewer" disabled={daily <= 1} onClick={() => setDaily(Math.max(1, daily - 1))} className="grid h-9 w-10 cursor-pointer place-items-center hover:bg-black/5 disabled:opacity-30">
                      <Minus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <span className="min-w-9 text-center text-sm font-extrabold" aria-live="polite">
                      {daily}
                    </span>
                    <button type="button" aria-label="More" disabled={daily >= maxDaily} onClick={() => setDaily(Math.min(maxDaily, daily + 1))} className="grid h-9 w-10 cursor-pointer place-items-center hover:bg-black/5 disabled:opacity-30">
                      <Plus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-black/[.08] bg-[#fbfbf0] p-3.5">
                  <span>
                    <b className="flex items-center gap-2 text-[13px]">
                      Submit without asking
                      <span className="rounded-full bg-[#222325] px-1.5 py-px text-[11px] font-extrabold text-[#e1f073]">Ultra</span>
                    </b>
                    <span className="text-xs text-[#66676b]">Off means you approve each one first.</span>
                  </span>
                  <Switch
                    on={autonomous && data?.access?.tier === "ultra"}
                    label="Submit without asking"
                    onClick={() => (data?.access?.tier === "ultra" ? setAutonomous(!autonomous) : upgrade("Ultra submits for you without asking.", "ultra"))}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-black/[.08] px-6 py-4">
                <Sheet.Close type="button" className={cn(stickerButtonVariants({ variant: "outline", size: "md" }), "br-lime")}>
                  Cancel
                </Sheet.Close>
                <button type="submit" disabled={busy || importing} className={cn(stickerButtonVariants({ variant: "primary", size: "md" }), "br-lime")}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  Start routine
                </button>
              </div>
            </form>
          </Sheet.Content>
        </Sheet.Portal>
      </Sheet.Root>
    </div>
  );
}
