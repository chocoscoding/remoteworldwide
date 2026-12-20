"use client";
import { useEffect, useState, useRef, useCallback, type ReactNode } from "react";
import Link from "next/link";
import {
  Layers,
  PanelsTopLeft,
  Plus,
  Settings2,
  SquarePen,
  X,
  Menu,
  History,
  Search,
  MessagesSquare,
  BriefcaseBusiness,
  FileText,
  ChartNoAxesColumn,
  Loader2,
  Send,
  User,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import * as Pop from "@radix-ui/react-popover";
import { Lottie } from "lottie-react";
import { cn } from "@/lib/utils";
import LogoMini from "@/app/components/svg/LogoMini";
import { stickerButtonVariants } from "@/app/components/dashboard/ui/StickerButton";
import NotificationBell from "@/app/components/dashboard/notifications/NotificationBell";
import { useSettings } from "@/app/(pages)/(dashboard)/dashboard/settings/SettingsProvider";
import { listCoachSessions, getCoachSession } from "@/app/lib/coach/api";
import Coaching from "../coach/Client";
import { api, ToolForm, Widget, CvOptions, label, type Values, type Tool } from "./tools";
import "./agent.css";

// The career coach's look (2026-12-19): its header, dark rail, white chat card, bubbles and composer.
const OUTLINE = cn(stickerButtonVariants({ variant: "outline", size: "sm" }), "br-lime");
const PRIMARY = cn(stickerButtonVariants({ variant: "primary", size: "sm" }), "br-lime");
const CHIP =
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-black/12 bg-white px-2.5 text-xs font-semibold text-primary/80 transition-colors hover:border-black/40 hover:text-primary";

/** The account's photo, as the coach shows it, or a plain person icon without one. */
function UserBadge() {
  const { profile } = useSettings();
  return (
    <div className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center overflow-hidden rounded-full bg-primary text-secondary">
      {profile.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <User className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
      )}
    </div>
  );
}

type Project = { _id: string; title: string; instructions: string; notes?: string; items: string[] };
type Chat = { _id: string; title: string; project?: string; workspace?: Pane };
type Tab = { key: string; title: string; turn: string; index: number; scroll?: number; draft?: string };
type Pane = { active: string; tabs: Tab[] };
type Turn = {
  _id: string;
  prompt: string;
  text: string;
  actions: { name: string; args: Values; cost: number }[];
  results: ({ data?: Values; error?: string; limit?: string; running?: boolean } | null)[];
  state: string;
};
type Setup = {
  access?: {tier:string;limits:{projects:number|null;fit:number|null};fitUsed:number};
  editable?:string[]|null;
  projects: Project[];
  chats: Chat[];
  tools: Tool[];
  plan?: { mode: string; limit: number; spent: number; limits?: Record<string, number> };
  grants: { _id: string; label: string; keyHint?: string; projects: string[]; history: boolean; futureFrom?: string; createProjects: boolean }[];
};
type Info = { chat: Chat; turns: Turn[] };
type Item = {
  id?: string;
  _id?: string;
  label?: string;
  role?: string;
  company?: string;
  kind?: string;
  summary?: string;
  title?: string;
};
const blank: Pane = { active: "", tabs: [] };
const human = (name: string) => {
  const t = label(name);
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const shortcuts = [
  ["search_jobs", "Find jobs", Search],
  ["application_tracker", "My tracker", BriefcaseBusiness],
  ["resume_library", "My CVs", FileText],
  ["weekly_report", "Weekly report", ChartNoAxesColumn],
] as const;
const tags: Record<string, string> = {
  resumes: "cv",
  applications: "application",
  result: "saved",
  evidence: "evidence",
  routines: "routine",
  contacts: "contact",
  items: "notification",
  activity: "activity",
};
/** One row of the dark rail; the selected one carries the hard shadow, as the coach's sessions do. */
function RailRow({ current, onClick, icon: Icon, disabled, children }: { current?: boolean; onClick: () => void; icon?: typeof Search; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" className="ag-row" aria-current={current ? "true" : undefined} onClick={onClick} disabled={disabled}>
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      <span>{children}</span>
    </button>
  );
}

const MENU_ITEM = "flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 text-[13px] font-semibold transition-colors";

/** A conversation in the rail. Hovering it shows a three-dots button whose menu renames or deletes it. */
function ChatRow({
  chat,
  current,
  locked,
  onOpen,
  onRename,
  onDelete,
}: {
  chat: Chat;
  current: boolean;
  locked: boolean;
  onOpen: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false),
    [confirm, setConfirm] = useState(false),
    [editing, setEditing] = useState(false),
    [title, setTitle] = useState(chat.title);
  const cancelled = useRef(false);
  const save = () => {
    setEditing(false);
    const next = title.trim().slice(0, 120);
    if (cancelled.current || !next || next === chat.title) {
      cancelled.current = false;
      setTitle(chat.title);
      return;
    }
    onRename(next);
  };
  if (editing)
    return (
      <input
        className="ag-rename"
        aria-label="Conversation name"
        autoFocus
        maxLength={120}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
      />
    );
  return (
    <div className={cn("ag-chat", open && "open")}>
      <RailRow current={current} onClick={onOpen}>
        {chat.title}
      </RailRow>
      {!locked && (
        <Pop.Root
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setConfirm(false);
          }}>
          <Pop.Trigger asChild>
            <button type="button" className="ag-dots" aria-label={"Options for " + chat.title}>
              <MoreHorizontal className="h-3.5 w-3.5" aria-hidden />
            </button>
          </Pop.Trigger>
          <Pop.Portal>
            <Pop.Content side="right" align="start" sideOffset={8} collisionPadding={8} className="z-50 w-48 rounded-lg bg-white p-1 text-primary br-shadow">
              {confirm ? (
                <div className="space-y-2.5 p-1.5">
                  <p className="text-[13px] font-semibold leading-snug">Delete this chat and its messages?</p>
                  <div className="flex gap-2">
                    <button type="button" className={cn(OUTLINE, "flex-1")} onClick={() => setOpen(false)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="h-8 flex-1 cursor-pointer rounded-lg bg-[#b23c26] px-3 text-xs font-semibold text-white hover:bg-[#9a311e]"
                      onClick={() => {
                        setOpen(false);
                        onDelete();
                      }}>
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className={cn(MENU_ITEM, "hover:bg-black/5")}
                    onClick={() => {
                      setOpen(false);
                      setTitle(chat.title);
                      setEditing(true);
                    }}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Rename
                  </button>
                  <button type="button" className={cn(MENU_ITEM, "text-[#b23c26] hover:bg-[#fdf4f2]")} onClick={() => setConfirm(true)}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    Delete
                  </button>
                </>
              )}
            </Pop.Content>
          </Pop.Portal>
        </Pop.Root>
      )}
    </div>
  );
}

export default function Workspace({ coaching, access = false }: { coaching: boolean; access?: boolean }) {
  const [setup, setSetup] = useState<Setup>(),
    [project, setProject] = useState(""),
    [chat, setChat] = useState<Info>(),
    [panel, setPanel] = useState(coaching ? "coaching" : access ? "access" : ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [pane, setPane] = useState<Pane>(blank),
    [prompt, setPrompt] = useState(""),
    [menu, setMenu] = useState(false),
    [query, setQuery] = useState(""),
    [tool, setTool] = useState<Tool>(),
    [rules, setRules] = useState<{ _id: string; active: boolean; criteria: { titles: string[] } }[]>([]);
  const [routine, setRoutine] = useState("");
  const [legacy, setLegacy] = useState<{ id: string; title: string | null }[]>([]);
  const end = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    seq = useRef(0);
  const readOnly = !!(project && setup?.editable && !setup.editable.includes(project));
  const current = setup?.projects.find((p) => p._id === project);
  const reload = useCallback(async () => {
    const s = await api<Setup>("workspace");
    setSetup(s);
    setTool(active => active && s.tools.find(t=>t.name===active.name));
    return s;
  }, []);
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "Please try again.");
  useEffect(() => {
    let disposed=false;
    const timer = setTimeout(() => void reload().then(s=>{
      if(disposed)return;
      const query=new URLSearchParams(window.location.search);
      if(query.get("tool")){
        const choice=s.tools.find(t=>t.name===query.get("tool"));
        if(choice){setTool(choice);setPanel("form");}
        else setError("This tool is unavailable for this account.");
      }
      const starter=query.get("start");
      if(starter==="search")setPrompt("Help me find remote roles that match my experience. Ask me where I can work and which roles I want first.");
      if(starter==="interview")setPrompt("Help me prepare for an interview. Ask me which job to focus on and practise one question at a time.");
      if(starter==="tracker")setPrompt("Review my tracked applications and suggest which ones need a follow-up this week.");
    }).catch(fail), 0);
    const refresh = () => { if (!document.hidden) void reload().catch(fail); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed=true;
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);
  const ready = Boolean(setup);
  useEffect(() => {
    if (ready && panel && panel !== "coaching") {
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [panel, ready]);
  useEffect(() => {
    if (chat) end.current?.scrollIntoView({ block: "nearest" });
  }, [chat]);
  const changePane = (value: Pane) => {
    setPane(value);
    if (chat) void api("configure", { kind: "tabs", id: chat.chat._id, workspace: value }).catch(fail);
  };
  const select = async (c?: Chat, p = "") => {
    if (busy) return;
    const n = ++seq.current;
    setError("");
    setPanel("");
    setMenu(false);
    setChat(undefined);
    setPane(blank);
    setRoutine("");
    setProject(c?.project || p);
    setPrompt("");
    if (c)
      try {
        const result = await api<Info>("chat/" + c._id);
        if (seq.current === n) {
          setChat(result);
          setPane(result.chat.workspace || blank);
        }
      } catch (e) {
        fail(e);
      }
  };
  const configure = async (body: Values) => {
    try {
      setError("");
      const value = await api<Project>("configure", body);
      await reload();
      setPanel("");
      if (body.kind === "project" && !body.id) await select(undefined, value._id);
    } catch (e) {
      fail(e);
    }
  };
  // The new name shows at once; a refusal puts the saved one back.
  function renameChat(c: Chat, title: string) {
    setSetup((s) => s && { ...s, chats: s.chats.map((x) => (x._id === c._id ? { ...x, title } : x)) });
    setChat((info) => (info && info.chat._id === c._id ? { ...info, chat: { ...info.chat, title } } : info));
    void api("configure", { kind: "rename-chat", id: c._id, title })
      .catch(fail)
      .finally(() => void reload().catch(fail));
  }
  function deleteChat(c: Chat) {
    setError("");
    void api("configure", { kind: "delete-chat", id: c._id })
      .then(async () => {
        if (chat?.chat._id === c._id) await select(undefined, project);
        await reload();
      })
      .catch(fail);
  }
  function share(ref: string, remove = false, target = project) {
    void api("configure", { kind: "share", id: target, ref, remove }).then(reload).catch(fail);
  }
  const show = (name: string) => {
    setPanel(name);
    setMenu(false);
    setQuery("");
    setError("");
    if (name === "tools") void reload().catch(fail);
    if (name === "library")
      void listCoachSessions()
        .then((r) => setLegacy(r.sessions))
        .catch(fail);
    if (name === "settings" || name === "budget")
      void api<{ routines: typeof rules }>("status")
        .then((s) => setRules(s.routines))
        .catch(fail);
  };
  async function ask(text: string, direct?: { name: string; args: Values }) {
    if (!text.trim() || busy || readOnly) return;
    setBusy(true);
    setPanel("");
    setError("");
    setMenu(false);
    try {
      const room = chat?.chat || (await api<Chat>("configure", { kind: "chat", title: "New chat", project: project || undefined }));
      if (!chat) setChat({ chat: room, turns: [] });
      const reply = await api<Turn>("ask", {
        chat: room._id,
        prompt: text,
        direct,
        routine: routine || undefined,
        active: pane.active,
      });
      setChat({ chat: room, turns: [...(chat?.turns || []), reply] });
      setPrompt("");
      await reload();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  function launch(name: string) {
    const t = setup?.tools.find((t) => t.name === name);
    if (!t) return;
    if (!t.locked && Object.keys(t.schema.properties || {}).every((k) => ["projectId", "requestId", "maxCredits"].includes(k)))
      void ask(human(name), { name, args: {} });
    else {
      setTool(t);
      show("form");
    }
  }
  async function run(turn: Turn, indices: number[], cancel = false) {
    if (!chat || busy) return;
    setBusy(true);
    setError("");
    try {
      await api("run", { turn: turn._id, indices, cancel });
      await Promise.all([api<Info>("chat/" + chat.chat._id).then(setChat), reload()]);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  function expand(t: Turn, i: number) {
    const key = t._id + "-" + i;
    const tabs = pane.tabs.some((tab) => tab.key === key)
      ? pane.tabs
      : [...pane.tabs, { key, title: human(t.actions[i].name), turn: t._id, index: i }];
    if (tabs.length > 30) {
      setError("Close a tab before opening another.");
      return;
    }
    changePane({ tabs, active: key });
  }
  function output(t: Turn, i: number, wide = false) {
    const action = t.actions[i],
      result = t.results[i],
      data = result?.data;
    if (result?.error) return <p role="alert">
      {result.limit === "insufficient_credits" ? <>You’re out of credits. <Link className="underline" href="/dashboard/settings/billing">View plans</Link> or wait for your next refill.</> : result.error}
    </p>;
    if (result?.running) return <p>Running…</p>;
    if (!data) return null;
    const card = setup?.tools.find((x) => x.name === action.name)?.card;
    return (
      <div className="ag-output">
        {!wide && (
          <button type="button" className={cn(OUTLINE, "self-start")} onClick={() => expand(t, i)}>
            <PanelsTopLeft className="h-3.5 w-3.5" aria-hidden />
            Open in workspace
          </button>
        )}
        {card ? <Widget name={action.name} data={data} /> : <pre>{JSON.stringify(data, null, 2)}</pre>}
        {wide &&
          Object.entries(tags).map(([field, kind]) => {
            const items = data[field];
            if (!Array.isArray(items)) return null;
            return (items as Item[]).map((item) => {
              const id = item.id || item._id;
              if (!id) return null;
              const ref = (action.name === "application_progress" ? "attempt" : kind) + ":" + id;
              return (
                <details key={ref}>
                  <summary>
                    {item.label || item.role || item.title || item.summary || kind} · {item.company || "Options"}
                  </summary>
                  <small>Reference {id}</small>
                  {setup?.projects.map((p) => (
                    <button key={p._id} onClick={() => share(ref, p.items.includes(ref), p._id)}>
                      {p.items.includes(ref) ? "Unlink from " : "Link to "}
                      {p.title}
                    </button>
                  ))}
                  {kind === "cv" && item.kind && (
                    <CvOptions
                      id={id}
                      kind={item.kind}
                      title={item.label || "Resume"}
                      projects={setup?.projects || []}
                      linked={() => void reload().catch(fail)}
                    />
                  )}
                </details>
              );
            });
          })}
      </div>
    );
  }
  const recent = setup?.chats.filter((c) => (c.project || "") === project);
  const modal = !!panel && panel !== "coaching";
  const active = pane.active && pane.tabs.length;
  const header = (
    <header className="sticky top-0 z-10 flex h-16 flex-none items-center justify-between gap-4 border-b border-black/10 bg-white/85 px-4 backdrop-blur-sm sm:px-8">
      <div className="flex min-w-0 items-center gap-2">
        {setup && (
          <button type="button" aria-label="Navigation" className={cn(OUTLINE, "min-[861px]:hidden px-2")} onClick={() => setMenu(true)}>
            <Menu className="h-4 w-4" aria-hidden />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-bold leading-tight text-primary">{current ? "Agent · " + current.title : "Agent"}</h1>
          <p className="truncate text-xs text-black/45">{current?.instructions || "Finds roles, prepares applications and reviews your progress"}</p>
        </div>
      </div>
      <div className="flex flex-none items-center gap-2.5">
        {current && (
          <button type="button" className={cn(OUTLINE, "max-sm:hidden")} onClick={() => show("edit")}>
            <Settings2 className="h-3.5 w-3.5" aria-hidden />
            Project settings
          </button>
        )}
        {pane.tabs.length > 0 && (
          <button
            type="button"
            className={OUTLINE}
            aria-label="Workspace tabs"
            onClick={() => changePane({ ...pane, active: pane.active ? "" : pane.tabs[0].key })}>
            <PanelsTopLeft className="h-3.5 w-3.5" aria-hidden />
            {pane.tabs.length}
          </button>
        )}
        {setup?.access?.tier && (
          <Link href="/dashboard/settings/billing" className={cn(OUTLINE, "capitalize max-sm:hidden")}>
            {setup.access.tier}
          </Link>
        )}
        <NotificationBell />
      </div>
    </header>
  );
  if (!setup)
    return (
      <div className="flex h-screen flex-col overflow-hidden bg-[#f6f6f6]">
        {header}
        <div className="m-auto inline-flex items-center gap-2 text-sm text-black/50" role="status">
          {error || (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Opening Agent…
            </>
          )}
        </div>
      </div>
    );
  // Coaching is its own screen (the coach's rail and composer), with a way back here.
  if (panel === "coaching") return <Coaching onBack={() => setPanel("")} />;
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f6f6f6]">
      {header}
      <main className="min-h-0 flex-1 px-3 py-3 sm:px-6 sm:py-5">
        <div className={"rww-agent" + (active ? " expanded" : "")}>
          <aside className={cn("ag-rail", menu && "shown")} aria-label="Agent navigation">
            <div className="ag-rail-scroll">
              <div className="ag-rail-head">
                <p className="ag-label">Agent</p>
                <button aria-label="Close navigation" className="ag-mobile ag-plus" onClick={() => setMenu(false)}>
                  <X className="h-3.5 w-3.5" strokeWidth={2.75} />
                </button>
              </div>
              <button type="button" className="ag-new" disabled={busy} onClick={() => void select(undefined, project)}>
                <SquarePen className="h-4 w-4" aria-hidden />
                New chat
              </button>

              <div className="ag-rail-head">
                <p className="ag-label">
                  Projects · {setup.projects.length}/{setup.access?.limits.projects ?? "∞"}
                </p>
                {setup.access?.limits.projects != null && setup.projects.length >= setup.access.limits.projects ? (
                  <Link href="/dashboard/settings/billing" className="ag-upgrade" aria-label="Upgrade for more projects">
                    Upgrade
                  </Link>
                ) : (
                  <button type="button" className="ag-plus" aria-label="Create project" title="New project" onClick={() => show("create")}>
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.75} />
                  </button>
                )}
              </div>
              {setup.projects.length === 0 && <p className="ag-rail-empty">No projects yet. A project keeps one search together.</p>}
              {setup.projects.map((p) => (
                <RailRow key={p._id} current={p._id === project} onClick={() => void select(undefined, p._id)}>
                  {p.title + (setup.editable && !setup.editable.includes(p._id) ? " · Read only" : "")}
                </RailRow>
              ))}

              <div className="ag-rail-head">
                <p className="ag-label">Conversations</p>
              </div>
              {!recent?.length && <p className="ag-rail-empty">No conversations yet. Each chat is kept here.</p>}
              {recent?.map((c) => (
                <ChatRow
                  key={c._id}
                  chat={c}
                  current={c._id === chat?.chat._id}
                  locked={readOnly}
                  onOpen={() => void select(c)}
                  onRename={(title) => renameChat(c, title)}
                  onDelete={() => deleteChat(c)}
                />
              ))}
            </div>
            <div className="ag-rail-foot">
              <RailRow onClick={() => launch("assistant_activity")} icon={ChartNoAxesColumn}>Activity</RailRow>
              <RailRow onClick={() => show("tools")} icon={Layers}>All tools</RailRow>
              <RailRow onClick={() => show("coaching")} icon={MessagesSquare}>Coaching & history</RailRow>
              <RailRow onClick={() => show("library")} icon={History}>Saved conversations</RailRow>
              <RailRow onClick={() => void select()} current={!project && !panel} icon={FileText}>Personal library</RailRow>
            </div>
          </aside>

          <section className="ag-card">
            <div className="ag-flow">
              {!chat?.turns.length && (
                <div className="m-auto flex max-w-[440px] flex-col items-center text-center">
                  <span aria-hidden className="flex items-center justify-center">
                    <Lottie src="/Lottie/neobrutalism/Search_Browser_lottie.json" autoplay loop speed={0.63} style={{ width: 200, height: 200 }} />
                  </span>
                  <p className="text-[15px] font-bold text-primary">{current ? "What’s next for " + current.title + "?" : "What can I help you do today?"}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-black/50">{current?.instructions || "Find roles, prepare an application or review your progress."}</p>
                  <div className="mt-5 grid w-full max-w-[380px] grid-cols-2 gap-2">
                    {shortcuts.map(([name, title, Icon]) => (
                      <button key={name} type="button" className={OUTLINE} onClick={() => launch(name)}>
                        <Icon className="h-3.5 w-3.5" aria-hidden />
                        {title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {chat?.turns.map((t) => {
                const pending = t.actions.flatMap((_, i) => (t.results[i] ? [] : [i]));
                return (
                  <div key={t._id} className="flex flex-col gap-5">
                    <div className="flex items-start justify-end gap-2.5">
                      <div className="max-w-[78%] whitespace-pre-line break-words rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-sm leading-relaxed text-white">{t.prompt}</div>
                      <UserBadge />
                    </div>
                    <div className="flex items-start gap-2.5">
                      <LogoMini aria-hidden className="mt-0.5 h-7 w-7 flex-none" />
                      <div className="flex min-w-0 max-w-[88%] flex-1 flex-col gap-2.5">
                        {t.text && (
                          <div className="w-fit max-w-full whitespace-pre-line break-words rounded-2xl rounded-tl-sm bg-[#f0f0ea] px-4 py-3 text-sm leading-relaxed text-black/80">
                            {t.text}
                          </div>
                        )}
                        {t.actions.map((a, i) => (
                          <div key={i}>
                            {t.results[i] ? (
                              output(t, i)
                            ) : (
                              <div className="rounded-xl border border-black/12 bg-white px-4 py-3.5">
                                <p className="text-sm font-bold text-primary">{human(a.name)}</p>
                                <p className="mt-0.5 text-xs text-black/50">{a.cost ? "Up to " + a.cost + " credits" : "No action credits"}</p>
                                <details className="mt-2">
                                  <summary>Review details</summary>
                                  <pre className="mt-2">{JSON.stringify(a.args, null, 2)}</pre>
                                </details>
                                {t.state === "pending" && (
                                  <button type="button" className={cn(PRIMARY, "mt-3")} disabled={busy} onClick={() => void run(t, [i])}>
                                    Approve action
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                        {t.state === "pending" && pending.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {pending.length > 1 && setup.plan?.mode !== "each" && (
                              <button type="button" className={PRIMARY} disabled={busy} onClick={() => void run(t, pending)}>
                                Approve task · up to {pending.reduce((n, i) => n + t.actions[i].cost, 0)} credits
                              </button>
                            )}
                            <button type="button" className={OUTLINE} disabled={busy} onClick={() => void run(t, [], true)}>
                              Cancel remaining
                            </button>
                          </div>
                        )}
                        {t.state === "cancelled" && <p className="text-xs text-black/45">Remaining actions cancelled</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
              {busy && (
                <div className="flex items-start gap-2.5">
                  <LogoMini aria-hidden className="mt-0.5 h-7 w-7 flex-none" />
                  <div role="status" aria-label="Agent is working" className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-[#f0f0ea] px-4 py-3.5">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-black/35" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-black/35 [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-black/35 [animation-delay:240ms]" />
                  </div>
                </div>
              )}
              <div ref={end} />
            </div>

            <div className="flex-none border-t border-black/10 bg-white px-4 pb-3 pt-4">
              {readOnly && (
                <p role="status" className="mb-3 text-xs text-black/55">
                  This project is read-only.{" "}
                  <Link href="/dashboard/settings/billing" className="font-semibold text-primary underline-offset-2 hover:underline">
                    View plans
                  </Link>
                </p>
              )}
              {error && !modal && (
                <p role="alert" className="mb-3">
                  {error}
                </p>
              )}
              <form
                className="flex items-end gap-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void ask(prompt);
                }}>
                <div className="flex min-w-0 flex-1 flex-col rounded-lg border border-black/12 bg-[#f6f6f6] transition-colors focus-within:border-black/30">
                  <textarea
                    rows={1}
                    autoComplete="off"
                    disabled={readOnly}
                    placeholder="Ask Agent about your job search…"
                    aria-label="Message Agent"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    className="max-h-[7.5rem] min-h-[44px] w-full resize-none bg-transparent px-4 pb-1 pt-3 text-sm leading-5 text-primary [field-sizing:content] placeholder:text-black/40 focus:outline-none disabled:cursor-not-allowed"
                  />
                  <div className="flex items-center gap-1.5 px-2 pb-2">
                    <button type="button" className={CHIP} onClick={() => show("tools")}>
                      <Plus className="h-3.5 w-3.5" aria-hidden />
                      Tools
                    </button>
                    <button type="button" className={CHIP} onClick={() => show("budget")}>
                      {routine ? "Routine budget" : "Account budget"}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={readOnly || busy || !prompt.trim()}
                  aria-label="Send"
                  title="Send"
                  className="inline-flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-lg bg-[#222325] text-white br-shadow-press br-lime disabled:pointer-events-none disabled:opacity-30">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </section>

          <section className="ag-card ag-pane" hidden={!active} aria-label="Workspace">
            <div className="flex flex-none items-center justify-between gap-2 border-b border-black/10 px-4 py-2.5">
              <p className="text-sm font-bold text-primary">Workspace</p>
              <button type="button" className={OUTLINE} onClick={() => changePane({ ...pane, active: "" })}>
                Back to chat
              </button>
            </div>
            <div className="ag-tabs">
              {pane.tabs.map((tab) => (
                <div key={tab.key}>
                  <button aria-current={pane.active === tab.key} onClick={() => changePane({ ...pane, active: tab.key })}>
                    {tab.title}
                  </button>
                  <button
                    aria-label={"Close " + tab.title}
                    onClick={() => {
                      const tabs = pane.tabs.filter((x) => x.key !== tab.key);
                      changePane({ tabs, active: tab.key === pane.active ? tabs.at(-1)?.key || "" : pane.active });
                    }}>
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
            {pane.tabs.map((tab) => {
              const t = chat?.turns.find((x) => x._id === tab.turn);
              return (
                <div className="ag-flow ag-pane-body" key={tab.key} hidden={tab.key !== pane.active}>
                  {t ? output(t, tab.index, true) : <p className="text-sm text-black/50">Open this result again from history.</p>}
                </div>
              );
            })}
          </section>

          <dialog ref={dialog} onCancel={() => setPanel("")} aria-label="Agent controls">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[15px]">RemoteWorldwide Agent</strong>
              <button className="ag-close" onClick={() => setPanel("")} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
        {panel === "library" && (
          <>
            <h2>Saved coaching conversations</h2>
            <p>Open coaching to continue a conversation, or import its messages into Agent.</p>
            {legacy.map((c) => (
              <details key={c.id}>
                <summary>{c.title || "Conversation"}</summary>
                <button
                  onClick={() =>
                    void getCoachSession(c.id)
                      .then(async (d) => {
                        const result = await api<Chat>("import-chat", { project: project || undefined, sessionId: d.session.id });
                        await reload();
                        await select(result);
                      })
                      .catch(fail)
                  }
                >
                  Copy to {current?.title || "personal chats"}
                </button>
              </details>
            ))}
          </>
        )}
        {panel === "tools" && (
          <>
            <h2>Tools</h2>
            {setup.access?.limits.fit != null && <small>{Math.max(0,setup.access.limits.fit-setup.access.fitUsed)} of {setup.access.limits.fit} resume fit checks left this month</small>}
            <input placeholder="Search tools" aria-label="Search tools" value={query} onChange={(e) => setQuery(e.target.value)} />
            {setup.tools
              .filter((t) => (label(t.name) + " " + t.description).toLowerCase().includes(query.toLowerCase()))
              .map((t) => (
                <button key={t.name} className="ag-tool" onClick={() => launch(t.name)}>
                  {human(t.name)}
                  <small className="capitalize">{t.locked ? human(t.requiredPlan || "pro")+" ↗" : t.price ? t.price + (t.name==="bulk_tailor_resumes" ? " credits each" : " credits") : "Included"}</small>
                </button>
              ))}
          </>
        )}
        {panel === "form" && tool && (
          <ToolForm key={tool.name} tool={tool} run={(args) => void ask(human(tool.name), { name: tool.name, args })} />
        )}
        {(panel === "create" || panel === "edit") && (
          <form
            key={panel}
            onSubmit={(e) => {
              e.preventDefault();
              void configure({
                kind: "project",
                id: panel === "edit" ? project : undefined,
                settings: Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
          >
            <h2>{panel === "create" ? "New project" : "Project settings"}</h2>
            <label>
              Project name
              <input name="title" required maxLength={120} defaultValue={panel === "edit" ? current?.title : ""} />
            </label>
            <label>
              Search goals and instructions
              <textarea name="instructions" maxLength={4000} rows={4} defaultValue={panel === "edit" ? current?.instructions : ""} />
            </label>
            <label>
              Handoff notes for connected assistants
              <textarea name="notes" maxLength={4000} rows={3} defaultValue={panel === "edit" ? current?.notes : ""} />
            </label>
            <button className="solid">Save project</button>
          </form>
        )}
        {panel === "budget" && (
          <>
            <h2>Charge paid actions to</h2>
            <p>Routine actions count toward both the routine limit and your account ceiling. You pay once.</p>
            <button
              onClick={() => {
                setRoutine("");
                setPanel("");
              }}
            >
              Account only
            </button>
            {rules
              .filter((r) => r.active && (!current || current.items.includes("routine:" + r._id)))
              .map((r) => (
                <button
                  key={r._id}
                  onClick={() => {
                    setRoutine(r._id);
                    setPanel("");
                  }}
                >
                  {r.criteria.titles.join(", ")}
                </button>
              ))}
            <button onClick={() => show("settings")}>Manage spending limits</button>
          </>
        )}
        {panel === "settings" && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const limits = Object.fromEntries(
                  rules.filter((r) => data.get(r._id) !== "").map((r) => [r._id, Number(data.get(r._id))]),
                );
                void configure({ kind: "budget", settings: { mode: data.get("mode"), limit: Number(data.get("limit")), limits } });
              }}
            >
              <h2>Spending controls</h2>
              <p>
                Chat uses the conversation allowance. Paid actions share your account balance. Limits apply cumulatively until you
                raise them. No credits are set aside.
              </p>
              <label>
                Approve spending
                <select name="mode" defaultValue={setup.plan?.mode || "task"}>
                  <option value="each">Ask for every paid action</option>
                  <option value="task">Approve a whole task</option>
                  <option value="allowance">Allow paid actions within limits</option>
                </select>
              </label>
              <label>
                Account ceiling in credits
                <input type="number" required name="limit" min="0" max="100000" defaultValue={setup.plan?.limit || 0} />
              </label>
              <small>{setup.plan?.spent || 0} credits counted against the ceiling. Check billing for actual charges.</small>
              {rules.map((r) => (
                <label key={r._id}>
                  {r.criteria.titles.join(", ")} · routine limit
                  <input
                    type="number"
                    min="0"
                    max="100000"
                    name={r._id}
                    defaultValue={setup.plan?.limits?.[r._id]}
                    placeholder="Use account ceiling"
                  />
                </label>
              ))}
              <button className="solid">Save limits</button>
            </form>
          </>
        )}
        {(panel === "settings" || panel === "access") && (
          <>
            <h2>Assistant access</h2>
            <Link href="/dashboard/settings/api-keys">Manage API keys and connections ↗</Link>
            {!setup.grants.length && <p>No active keys or connected apps.</p>}
            {setup.grants.map((g) => (
              <form
                key={g._id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  void configure({
                    kind: "access",
                    grant: g._id,
                    settings: {
                      ids: d.getAll("project"),
                      future: d.has("future"),
                      history: d.has("history"),
                      create: d.has("create"),
                    },
                  });
                }}
              >
                <h2>{g.label}{g.keyHint && <small> · API key {g.keyHint}</small>}</h2>
                <small>{g.history ? "Full history" : "Summary only"}</small>
                <button
                  type="button"
                  onClick={(e) =>
                    e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[name="project"]').forEach((i) => {
                      i.checked = true;
                    })
                  }
                >
                  Select all current projects
                </button>
                {setup.projects.map((p) => (
                  <label key={p._id}>
                    <input type="checkbox" name="project" value={p._id} defaultChecked={g.projects?.includes(p._id)} /> {p.title}
                  </label>
                ))}
                <label>
                  <input type="checkbox" name="future" defaultChecked={!!g.futureFrom} /> Include future projects
                </label>
                <label>
                  <input type="checkbox" name="create" defaultChecked={g.createProjects} /> Allow creating projects
                </label>
                <label>
                  <input type="checkbox" name="history" defaultChecked={g.history} /> Allow complete project conversations
                </label>
                <button className="solid">Save access</button>
              </form>
            ))}
          </>
        )}
          </dialog>
        </div>
      </main>
    </div>
  );
}
