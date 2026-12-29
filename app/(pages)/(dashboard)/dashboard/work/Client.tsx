"use client";

// My work (owner, 2026-12-29, RWW/WORK-TO-CV-PLAN.md): the projects a person's assistant saved from a
// chat folder or a repo, or that they brought in here from GitHub or by pasting, and the CV entry
// written from each. Nothing goes on a CV without the press of a button on wording they can edit.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, ChevronDown, Copy, Github, Loader2, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "@/app/components/navigation/HoverPrefetchLink";
import StickerButton, { stickerButtonVariants } from "@/app/components/dashboard/ui/StickerButton";
import SlidingTabs, { slidingTabId, slidingTabPanelId } from "@/app/components/dashboard/ui/SlidingTabs";
import NotificationBell from "@/app/components/dashboard/notifications/NotificationBell";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { apiMessage } from "@/app/lib/api/core";
import { listResumeSummaries } from "@/app/lib/resume/api";
import type { ResumeDocumentSummary } from "@/app/lib/dashboard/types";
import { itemAsTyped, workChoices, type GithubLink, type GithubWork, type WorkEntry, type WorkItem, type WorkPage, type WorkRecord } from "@/app/lib/work/records";

const card = "rounded-[14px] border border-black/10 bg-white";
const field = "mt-1.5 h-10 w-full rounded-[10px] border border-black/15 bg-white px-3 text-sm font-normal text-primary outline-none transition-colors focus:border-[#222325]";
const area = "mt-1.5 w-full resize-y rounded-[10px] border border-black/15 bg-white px-3 py-2.5 text-[13px] font-normal leading-relaxed text-primary outline-none transition-colors focus:border-[#222325]";
const label = "block text-[13px] font-bold text-primary";
const muted = "text-[13px] text-[#66676b]";
const alertBox = "rounded-[10px] border border-[#b23c26]/20 bg-[#fdf4f2] px-4 py-3 text-sm text-[#b23c26]";

const ASK = "Add everything I did in this project to my CV with RemoteWorldwide.";
type Route = "assistant" | "github" | "paste";
const ROUTES: { id: Route; label: string }[] = [{ id: "assistant", label: "Your assistant" }, { id: "github", label: "GitHub" }, { id: "paste", label: "Paste" }];
const TABS = "work-from";
const KINDS = [["", "Choose"], ["job", "A job"], ["freelance", "Freelance"], ["own", "My own project"], ["open-source", "Open source"], ["study", "Study"]] as const;
const PARTS = [["", "Choose"], ["alone", "I did it alone"], ["led", "I led it"], ["team", "I was in a team"]] as const;

const post = <T,>(path: string, body: object = {}) => apiPost<T>(`/api/agent/${path}`, body);

function CopyButton({ text, children }: { text: string; children: string }) {
  const [done, setDone] = useState(false);
  return (
    <StickerButton variant="outline" size="sm" onClick={() => {
      void navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => {});
    }}>
      {done ? <Check size={14} /> : <Copy size={14} />}{done ? "Copied" : children}
    </StickerButton>
  );
}

function FromGithub({ link, saved, relink }: { link: GithubLink; saved: (work: WorkRecord) => void; relink: () => void }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [repos, setRepos] = useState<{ repo: string; private: boolean }[]>();
  const [repo, setRepo] = useState("");
  const [username, setUsername] = useState("");
  const [found, setFound] = useState<{ work: GithubWork; choices: WorkItem[] }>();
  const [ticked, setTicked] = useState<number[]>([]);

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setError("");
    try { await fn(); } catch (e) { setError(apiMessage(e)); } finally { setBusy(""); }
  };
  useEffect(() => {
    if (!link.connected) return;
    let live = true;
    post<{ repositories: { repo: string; private: boolean }[] }>("work/github").then((r) => { if (live) setRepos(r.repositories); }, (e) => { if (live) setError(apiMessage(e)); });
    return () => { live = false; };
  }, [link.connected]);

  const read = (e: FormEvent) => {
    e.preventDefault();
    void run("read", async () => {
      const work = await post<GithubWork>("work/github", { repo: repo.trim(), ...(username.trim() ? { username: username.trim() } : {}) });
      const choices = workChoices(work);
      setFound({ work, choices });
      // Merged pull requests are finished pieces of work, so they start ticked.
      setTicked(choices.flatMap((c, i) => (c.seen === "Pull request" ? [i] : [])).slice(0, 10));
    });
  };
  const save = () => run("save", async () => {
    if (!found) return;
    const { work } = found;
    const recent = Date.now() - Date.parse(work.lastCommit ?? "") < 60 * 86_400_000;
    saved(await post<WorkRecord>("work/save", {
      name: work.repo.split("/")[1].slice(0, 120),
      source: "github",
      ...(work.link ? { link: work.link } : {}),
      ...(work.firstCommit ? { start: work.firstCommit.slice(0, 7) } : {}),
      ...(recent ? { ongoing: true } : work.lastCommit ? { end: work.lastCommit.slice(0, 7) } : {}),
      coverage: work.coverage?.slice(0, 300),
      tools: work.languages ?? [],
      items: ticked.map((i) => found.choices[i]),
    }));
    setFound(undefined);
  });

  return (
    <div className="space-y-4">
      {error && <p role="alert" className={alertBox}>{error}</p>}
      <form onSubmit={read} className="grid gap-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
        <label className={label}>Repository
          <input className={field} required list="work-repos" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="owner/name" maxLength={200} />
          <datalist id="work-repos">{repos?.map((r) => <option key={r.repo} value={r.repo}>{r.private ? "Private" : "Public"}</option>)}</datalist>
        </label>
        {link.connected
          ? <p className="flex h-10 items-center gap-2 text-sm font-semibold"><Github size={16} />@{link.login}</p>
          : <label className={label}>Your GitHub username
              <input className={field} required value={username} onChange={(e) => setUsername(e.target.value)} maxLength={39} />
            </label>}
        <StickerButton type="submit" className="h-10" disabled={!!busy}>{busy === "read" && <Loader2 size={14} className="animate-spin" />}Find my work</StickerButton>
      </form>
      {link.available && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-semibold">
          {link.connected ? <>
            {link.manage && <a href={link.manage} className="underline underline-offset-4">Choose repositories</a>}
            <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => void run("off", async () => { await post("github/disconnect"); setRepos(undefined); relink(); })}>Disconnect</button>
          </> : (
            <button type="button" className="inline-flex cursor-pointer items-center gap-1.5 underline underline-offset-4" onClick={() => void run("on", async () => { location.href = (await post<{ url: string }>("github/connect")).url; })}>
              <Github size={14} />Connect private repositories
            </button>
          )}
        </div>
      )}
      {found && (
        <div className="space-y-3 border-t border-black/10 pt-4">
          <p className={label}>Tick what belongs on your CV</p>
          <ul className="max-h-[360px] divide-y divide-black/10 overflow-y-auto rounded-[10px] border border-black/10">
            {found.choices.map((choice, i) => {
              const on = ticked.includes(i);
              return (
                <li key={i}>
                  <label className={cn("flex cursor-pointer items-start gap-3 px-3 py-2.5 text-[13px]", on && "bg-[#f9fbe6]")}>
                    <input type="checkbox" className="mt-0.5 accent-[#222325]" checked={on} disabled={!on && ticked.length >= 20}
                      onChange={() => setTicked((now) => (on ? now.filter((n) => n !== i) : [...now, i]))} />
                    <span className="min-w-0 flex-1 break-words">{choice.did}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <StickerButton onClick={() => void save()} disabled={!ticked.length || !!busy}>{busy === "save" && <Loader2 size={14} className="animate-spin" />}Save {ticked.length || ""}</StickerButton>
        </div>
      )}
    </div>
  );
}

function FromPaste({ prompt, saved }: { prompt: string; saved: (work: WorkRecord) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      setBusy(true);
      setError("");
      post<WorkRecord>("work/paste", { text }).then((work) => { setText(""); saved(work); }, (x) => setError(apiMessage(x))).finally(() => setBusy(false));
    }}>
      {error && <p role="alert" className={alertBox}>{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">Send this prompt in your chat folder, then paste the answer here.</p>
        <CopyButton text={prompt}>Copy prompt</CopyButton>
      </div>
      <textarea aria-label="The answer from your assistant" className={area} rows={5} required maxLength={60000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the answer" />
      <StickerButton type="submit" disabled={busy || !text.trim()}>{busy && <Loader2 size={14} className="animate-spin" />}Save</StickerButton>
    </form>
  );
}

function Entry({ work, entry, resumes, placed }: { work: WorkRecord; entry: WorkEntry; resumes: ResumeDocumentSummary[]; placed: () => void }) {
  const [bullets, setBullets] = useState(entry.bullets);
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "new");
  const [change, setChange] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<{ id: string; label: string }>();
  const kept = bullets.map((b) => b.trim()).filter(Boolean);
  const add = async () => {
    setBusy(true);
    setError("");
    try {
      const target = resumeId === "new" ? "new" : change ? "same" : "copy";
      setOpen(await post<{ id: string; label: string }>("work/place", { recordId: work._id, entryId: entry.id, bullets: kept, target, ...(target === "new" ? {} : { resumeId }) }));
      placed();
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 rounded-[12px] border border-[#9aab12]/35 bg-[#fbfcef] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[15px] font-bold">{entry.title}</p>
          <p className={muted}>{[entry.organisation, entry.dates].filter(Boolean).join(" · ")}</p>
        </div>
        <CopyButton text={kept.map((b) => `• ${b}`).join("\n")}>Copy</CopyButton>
      </div>
      <ul className="space-y-2">
        {bullets.map((bullet, i) => (
          <li key={i} className="flex items-start gap-1">
            <textarea aria-label={`Bullet ${i + 1}`} className={cn(area, "mt-0")} rows={2} maxLength={400} value={bullet} onChange={(e) => setBullets((now) => now.map((b, n) => (n === i ? e.target.value : b)))} />
            <button type="button" aria-label={`Remove bullet ${i + 1}`} className="cursor-pointer p-2 text-black/50 hover:text-black" onClick={() => setBullets((now) => now.filter((_, n) => n !== i))}><X size={15} /></button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className={alertBox}>{error}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <label className={cn(label, "min-w-[200px] flex-1")}>Add to
          <select className={field} value={resumeId} onChange={(e) => { setResumeId(e.target.value); setOpen(undefined); }}>
            {resumes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            <option value="new">A new CV</option>
          </select>
        </label>
        {resumeId !== "new" && (
          <label className={cn(label, "min-w-[170px]")}>Save as
            <select className={field} value={change ? "same" : "copy"} onChange={(e) => setChange(e.target.value === "same")}>
              <option value="copy">A copy</option>
              <option value="same">This CV</option>
            </select>
          </label>
        )}
        <StickerButton className="h-10" onClick={() => void add()} disabled={busy || !kept.length}>{busy && <Loader2 size={14} className="animate-spin" />}Add</StickerButton>
      </div>
      {open && (
        <Link href={`/dashboard/resume?doc=${encodeURIComponent(open.id)}`} className={cn(stickerButtonVariants({ variant: "secondary", size: "md" }))}>
          <Check size={15} />Open {open.label}<ArrowUpRight size={15} />
        </Link>
      )}
    </div>
  );
}

type Row = WorkItem & { before: WorkItem };
const rowsOf = (items: WorkItem[]): Row[] => items.map((item) => ({ ...item, before: item }));

const detailsOf = (w: WorkRecord) => ({
  name: w.name, kind: w.kind ?? "", organisation: w.organisation ?? "", role: w.role ?? "", part: w.part ?? "",
  start: w.start ?? "", end: w.end ?? "", ongoing: w.ongoing ?? false,
});

function Record({ work, resumes, startOpen, changed, removed, placed }: {
  work: WorkRecord; resumes: ResumeDocumentSummary[]; startOpen: boolean; changed: (work: WorkRecord) => void; removed: () => void; placed: () => void;
}) {
  const [open, setOpen] = useState(startOpen);
  const [details, setDetails] = useState(detailsOf(work));
  // Each row keeps what it was, so a number the person typed can be told from one the assistant wrote.
  const [items, setItems] = useState<Row[]>(() => rowsOf(work.items));
  const [as, setAs] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);
  const entry = work.entries.at(-1);
  const set = (patch: Partial<typeof details>) => setDetails((now) => ({ ...now, ...patch }));
  const setItem = (i: number, patch: Partial<WorkItem>) => setItems((now) => now.map((item, n) => (n === i ? { ...item, ...patch } : item)));
  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setError("");
    try { await fn(); } catch (e) { setError(apiMessage(e)); } finally { setBusy(""); }
  };
  const save = async () => {
    // Blank means "not known yet", which the record says by leaving it out.
    const filled = Object.fromEntries(Object.entries(details).filter(([key, value]) => key === "ongoing" || (value !== "" && !(key === "end" && details.ongoing))));
    const next = items.map((item) => itemAsTyped(item.before, item));
    const saved = await post<WorkRecord>("work/save", { recordId: work._id, ...filled, items: next });
    setItems(rowsOf(saved.items));
    changed({ ...saved, entries: work.entries });
  };
  const write = () => run("write", async () => {
    await save();
    await post("work/entry", { recordId: work._id, ...(as ? { as } : {}) });
    placed();
  });

  return (
    <li className={card}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left sm:px-5">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold">{work.name}</span>
          <span className={cn(muted, "block truncate")}>
            {[work.organisation, entry ? "Entry written" : work.questions.length ? `${work.questions.length} to answer` : "Ready to write", work.usedIn.at(-1)?.label].filter(Boolean).join(" · ")}
          </span>
        </span>
        <ChevronDown size={18} className={cn("flex-none transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-5 border-t border-black/10 px-4 py-5 sm:px-5">
          {entry && <Entry key={entry.id} work={work} entry={entry} resumes={resumes} placed={placed} />}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Name<input className={field} value={details.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} /></label>
            <label className={label}>What was it?
              <select className={field} value={details.kind} onChange={(e) => set({ kind: e.target.value })}>{KINDS.map(([v, t]) => <option key={v} value={v} disabled={!v}>{t}</option>)}</select>
            </label>
            <label className={label}>Your role<input className={field} value={details.role} maxLength={120} onChange={(e) => set({ role: e.target.value })} /></label>
            <label className={label}>Who for<input className={field} value={details.organisation} maxLength={120} placeholder="Employer or client" onChange={(e) => set({ organisation: e.target.value })} /></label>
            <label className={label}>Your part
              <select className={field} value={details.part} onChange={(e) => set({ part: e.target.value })}>{PARTS.map(([v, t]) => <option key={v} value={v} disabled={!v}>{t}</option>)}</select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>Started<input type="month" className={field} value={details.start} onChange={(e) => set({ start: e.target.value })} /></label>
              <label className={label}>Finished<input type="month" className={field} value={details.ongoing ? "" : details.end} disabled={details.ongoing} onChange={(e) => set({ end: e.target.value })} /></label>
              <label className="col-span-2 flex items-center gap-2 text-[13px]"><input type="checkbox" className="accent-[#222325]" checked={details.ongoing} onChange={(e) => set({ ongoing: e.target.checked })} />Still going</label>
            </div>
          </div>
          <ul className="space-y-3">
            {items.map((item, i) => (
              <li key={i} className="rounded-[12px] border border-black/10 p-3">
                <div className="flex items-start gap-1">
                  <textarea aria-label={`What you did ${i + 1}`} className={cn(area, "mt-0 font-semibold")} rows={2} maxLength={400} value={item.did} onChange={(e) => setItem(i, { did: e.target.value })} />
                  {items.length > 1 && <button type="button" aria-label={`Remove work ${i + 1}`} className="cursor-pointer p-2 text-black/50 hover:text-black" onClick={() => setItems((now) => now.filter((_, n) => n !== i))}><X size={15} /></button>}
                </div>
                <input aria-label={`What changed because of work ${i + 1}`} className={cn(field, "text-[13px]")} maxLength={400} value={item.result ?? ""} placeholder="What changed because of it? Add a number if you have one" onChange={(e) => setItem(i, { result: e.target.value })} />
                {!!item.figures?.length && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {item.figures.map((figure, n) => {
                      const guess = figure.basis === "guess";
                      const setFigures = (figures: WorkItem["figures"]) => setItem(i, { figures });
                      return (
                        <span key={n} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs", guess ? "border-[#b23c26]/25 bg-[#fdf4f2]" : "border-black/10 bg-[#f3f3f3]")}>
                          <b>{figure.value}</b>{figure.what}
                          {guess && <button type="button" className="cursor-pointer font-bold underline underline-offset-2" onClick={() => setFigures(item.figures!.map((f, m) => (m === n ? { ...f, basis: "told" } : f)))}>It’s right</button>}
                          <button type="button" aria-label={`Remove ${figure.value}`} className="cursor-pointer" onClick={() => setFigures(item.figures!.filter((_, m) => m !== n))}><X size={12} /></button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {error && <p role="alert" className={alertBox}>{error}</p>}
          <div className="flex flex-wrap items-end gap-3">
            <label className={cn(label, "w-[190px]")}>Put it under
              <select className={field} value={as || (["job", "freelance"].includes(details.kind) ? "experience" : "project")} onChange={(e) => setAs(e.target.value)}>
                <option value="experience">Experience</option>
                <option value="project">Projects</option>
              </select>
            </label>
            <StickerButton className="h-10" onClick={() => void write()} disabled={!!busy}>{busy === "write" && <Loader2 size={14} className="animate-spin" />}{entry ? "Write it again" : "Write my CV entry"}</StickerButton>
            <StickerButton variant="outline" className="h-10" onClick={() => void run("save", save)} disabled={!!busy}>{busy === "save" && <Loader2 size={14} className="animate-spin" />}Save</StickerButton>
            <button type="button" className="ml-auto inline-flex h-10 cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[#b23c26]" disabled={!!busy}
              onClick={() => (sure ? void run("delete", async () => { await post("work/delete", { recordId: work._id }); removed(); }) : setSure(true))}>
              <Trash2 size={14} />{sure ? "Delete for good" : "Delete"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function WorkClient() {
  const back = useSearchParams().get("github");
  const [data, setData] = useState<WorkPage>();
  const [resumes, setResumes] = useState<ResumeDocumentSummary[]>([]);
  const [route, setRoute] = useState<Route>(back ? "github" : "assistant");
  const [error, setError] = useState(back === "failed" ? "GitHub wasn’t connected. Try again." : "");
  const [fresh, setFresh] = useState("");
  const load = useCallback(async () => {
    try {
      const [page, docs] = await Promise.all([apiGet<WorkPage>("/api/agent/work"), listResumeSummaries().catch(() => [])]);
      setData(page);
      setResumes(docs.filter((d) => !d.archived));
    } catch (e) {
      setError(apiMessage(e));
    }
  }, []);
  // The first read of the page's data.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  const added = (work: WorkRecord) => { setFresh(work._id); void load(); };

  return (
    <div className="min-h-screen bg-[#f6f6f6] text-primary">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-black/10 bg-white/85 px-4 backdrop-blur-sm sm:px-8">
        <h1 className="truncate text-[17px] font-bold">My work</h1>
        <NotificationBell />
      </header>
      <main className="mx-auto max-w-[900px] space-y-5 px-4 py-6 md:px-7">
        {error && <p role="alert" className={alertBox}>{error}</p>}
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 px-4 py-4 sm:px-5">
            <h2 className="text-lg font-bold">Turn work into a CV entry</h2>
            <SlidingTabs value={route} options={ROUTES} onChange={setRoute} className="w-full sm:w-[360px]" tablist={{ id: TABS, label: "Where the work is" }} />
          </div>
          <div role="tabpanel" id={slidingTabPanelId(TABS, route)} aria-labelledby={slidingTabId(TABS, route)} className="p-4 sm:p-5">
            {route === "assistant" && (
              <div className="space-y-4">
                <p className="text-sm">Open the chat folder or repository and say:</p>
                <p className="rounded-[10px] bg-[#222325] px-4 py-3 text-[15px] font-semibold text-white">{ASK}</p>
                <div className="flex flex-wrap gap-3">
                  <CopyButton text={ASK}>Copy</CopyButton>
                  <Link href="/dashboard/mcp" className={cn(stickerButtonVariants({ variant: "outline", size: "sm" }), "br-lime")}>Connect an assistant</Link>
                </div>
              </div>
            )}
            {route === "github" && data && <FromGithub link={data.github} saved={added} relink={() => void load()} />}
            {route === "paste" && data && <FromPaste prompt={data.prompt} saved={added} />}
          </div>
        </section>
        {!data && !error && <div className="grid place-items-center py-12"><Loader2 className="animate-spin" aria-label="Loading" /></div>}
        {!!data?.work.length && (
          <ul className="space-y-3">
            {data.work.map((work) => (
              <Record key={work._id} work={work} resumes={resumes} startOpen={work._id === fresh || data.work.length === 1}
                changed={(next) => setData((now) => now && { ...now, work: now.work.map((w) => (w._id === next._id ? next : w)) })}
                removed={() => void load()} placed={() => void load()} />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
