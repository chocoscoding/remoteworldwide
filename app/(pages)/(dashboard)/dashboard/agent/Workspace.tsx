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
  ChevronDown,
  Folder,
  MessageSquare,
  ArrowUp,
  History,
  Search,
  MessagesSquare,
  BriefcaseBusiness,
  FileText,
  ChartNoAxesColumn,
  Loader2,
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
import { chatReply, type ChatReply } from "./chatReply";
import { ToolPicker } from "./ToolPicker";
import "./agent.css";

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

function UserMessage({ text }: { text: string }) {
  return (
    <div className="flex items-start justify-end gap-2.5">
      <div className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-sm leading-relaxed text-white">{text}</div>
      <UserBadge />
    </div>
  );
}

function InlineReply({ reply, onOpen }: { reply: ChatReply; onOpen?: () => void }) {
  const [more, setMore] = useState(false);
  const { lines = [], preview = 3 } = reply;
  const hidden = lines.length - preview;
  return (
    <div className="w-fit max-w-full text-sm leading-relaxed text-primary">
      <p className="w-fit rounded-2xl rounded-tl-sm bg-[#f0f0ea] px-4 py-3">{reply.text}</p>
      {lines.length > 0 && (more || preview > 0) && (
        <ul className="max-w-[72ch] divide-y divide-black/10 px-1">
          {lines.slice(0, more ? lines.length : preview).map((line, i) => (
            <li key={i} className="py-2.5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                {line.unread && <span className="text-xs font-bold text-[#46701c]">Unread</span>}
                {line.href ? (
                  <Link href={line.href} className="font-semibold underline decoration-black/25 underline-offset-4 hover:decoration-black">
                    {line.title}
                  </Link>
                ) : <span className="font-semibold">{line.title}</span>}
                <span className="text-xs text-black/60">{line.meta}</span>
              </div>
              {line.detail && <p className="text-[13px] text-black/65">{line.detail}</p>}
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <button type="button" className="inline-flex items-center gap-1.5 px-1 py-1.5 text-[13px] font-semibold hover:underline"
          aria-expanded={more} onClick={() => setMore(!more)}>
          {more ? "Show less" : preview ? `Show ${hidden} more` : `Show ${hidden} earlier notification${hidden === 1 ? "" : "s"}`}
          <ChevronDown aria-hidden className={cn("size-3.5", more && "rotate-180")} />
        </button>
      )}
      {onOpen && lines.length > 0 && (more || hidden <= 0) && (
        <button type="button" onClick={onOpen} className="px-1 py-1.5 text-[13px] font-semibold hover:underline">
          Open in workspace
        </button>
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
  projectChoice?: "browse" | "pick";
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
      <RailRow current={current} onClick={onOpen} icon={MessageSquare}>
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
            <Pop.Content side="right" align="start" sideOffset={8} collisionPadding={8} className="z-50 w-48 rounded-xl border border-white/15 bg-[#28292b] p-1 text-white shadow-xl">
              {confirm ? (
                <div className="space-y-2.5 p-1.5">
                  <p className="text-[13px] font-semibold leading-snug">Delete this chat and its messages?</p>
                  <div className="flex gap-2">
                    <button type="button" className="h-8 flex-1 rounded-lg bg-white/10 text-xs font-semibold hover:bg-white/20" onClick={() => setOpen(false)}>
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
                    className={cn(MENU_ITEM, "hover:bg-white/10")}
                    onClick={() => {
                      setOpen(false);
                      setTitle(chat.title);
                      setEditing(true);
                    }}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Rename
                  </button>
                  <button type="button" className={cn(MENU_ITEM, "text-[#ffaca1] hover:bg-white/10")} onClick={() => setConfirm(true)}>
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

export default function Workspace({ coaching }: { coaching: boolean }) {
  const [setup, setSetup] = useState<Setup>(),
    [project, setProject] = useState(""),
    [chat, setChat] = useState<Info>(),
    [panel, setPanel] = useState(coaching ? "coaching" : ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [sending, setSending] = useState(""),
    [pane, setPane] = useState<Pane>(blank),
    [prompt, setPrompt] = useState(""),
    [menu, setMenu] = useState(false),
    [menuSearch, setMenuSearch] = useState(""),
    [tool, setTool] = useState<Tool>(),
    [rules, setRules] = useState<{ _id: string; active: boolean; criteria: { titles: string[] } }[]>([]);
  const [legacy, setLegacy] = useState<{ id: string; title: string | null }[]>([]);
  const newProjectQuestion = useRef<Turn | undefined>(undefined);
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
    if (chat || sending) end.current?.scrollIntoView({ block: "nearest" });
  }, [chat, sending]);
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
      if (body.kind === "project" && !body.id) {
        const question = newProjectQuestion.current;
        newProjectQuestion.current = undefined;
        if (question) chooseProject(question, value._id);
        else await select(undefined, value._id);
      }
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
  const show = (name: string, question?: Turn) => {
    if (name === "create") newProjectQuestion.current = question;
    setPanel(name);
    setMenu(false);
    setError("");
    if (name === "tools") void reload().catch(fail);
    if (name === "library")
      void listCoachSessions()
        .then((r) => setLegacy(r.sessions))
        .catch(fail);
    if (name === "settings")
      void api<{ routines: typeof rules }>("status")
        .then((s) => setRules(s.routines))
        .catch(fail);
  };
  async function ask(text: string, direct?: { name: string; args: Values }, selectedProject?: string) {
    const target = selectedProject ?? project;
    const switching = target !== project;
    if (!text.trim() || busy || (!switching && readOnly)) return;
    // React state still refers to the previous room during this click.
    // A different project gets only this question, never the old history or tabs.
    const previous = switching ? undefined : chat;
    if (switching) void select(undefined, target);
    setBusy(true);
    setSending(text);
    if (!direct) setPrompt("");
    setPanel("");
    setError("");
    setMenu(false);
    try {
      const room = previous?.chat || (await api<Chat>("configure", { kind: "chat", title: "New chat", project: target || undefined }));
      if (!previous) setChat({ chat: room, turns: [] });
      const reply = await api<Turn>("ask", {
        chat: room._id,
        prompt: text,
        direct,
        active: switching ? undefined : pane.active,
        projectSelected: selectedProject !== undefined,
      });
      setChat({ chat: room, turns: [...(previous?.turns || []), reply] });
      void reload().catch(fail);
    } catch (e) {
      if (!direct) setPrompt((draft) => draft || text);
      fail(e);
    } finally {
      setSending("");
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
    const reply = chatReply(action.name, data);
    if (reply && !wide) {
      const canOpen = action.name !== "notifications" || !!setup?.projects.length;
      return <InlineReply reply={reply} onOpen={canOpen ? () => expand(t, i) : undefined} />;
    }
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
  function chooseProject(turn: Turn, target: string) {
    if (busy || prompt.trim()) return;
    if (turn.projectChoice === "browse") {
      if (target !== project) void select(undefined, target);
      return;
    }
    void ask(turn.prompt, undefined, target);
  }

  function projectOptions(turn: Turn, workspace: Setup) {
    const picking = turn.projectChoice !== "browse";
    const available = workspace.projects.filter(p => !workspace.editable || workspace.editable.includes(p._id));
    const disabled = busy || !!prompt.trim();
    return (
      <div className="max-w-2xl">
        <p className="w-fit rounded-2xl rounded-tl-sm bg-[#f0f0ea] px-4 py-3 text-sm leading-relaxed text-black/80">
          {available.length ? (picking ? "Which project should I use?" : "Which project would you like to open?")
            : workspace.projects.length ? "Your projects are read-only right now." : "You don’t have any projects yet."}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {available.map(p => (
            <button key={p._id} type="button" className={cn(OUTLINE, "h-auto max-w-full whitespace-normal py-2 text-left")}
              disabled={disabled} onClick={() => chooseProject(turn, p._id)}>
              <Folder className="size-4 shrink-0" aria-hidden /> {p.title}
            </button>
          ))}
          <button type="button" className={OUTLINE} disabled={disabled} onClick={() => chooseProject(turn, "")}>
            <User className="size-4" aria-hidden /> Personal library
          </button>
          {!workspace.projects.length && workspace.access?.limits.projects !== 0 && (
            <button type="button" className={OUTLINE} disabled={disabled} onClick={() => show("create", picking ? turn : undefined)}>
              <Plus className="size-4" aria-hidden /> New project
            </button>
          )}
        </div>
      </div>
    );
  }

  const filter = menuSearch.trim().toLowerCase();
  const projects = setup?.projects.filter((p) => p.title.toLowerCase().includes(filter));
  const recent = setup?.chats.filter((c) => filter ? c.title.toLowerCase().includes(filter) : (c.project || "") === project);
  const showPersonal = "personal library".includes(filter);
  const modal = !!panel && panel !== "coaching";
  const active = pane.active && pane.tabs.length;
  const empty = !chat?.turns.length && !busy;
  const header = (
    <header className="sticky top-0 z-10 flex h-16 flex-none items-center justify-between gap-4 border-b border-black/10 bg-white px-4 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="min-w-0 truncate text-[17px] font-bold text-primary">{current ? current.title : "Agent"}</h1>
        {setup && (
          <Pop.Root open={menu} onOpenChange={(open) => {
            if (open) setMenuSearch("");
            setMenu(open);
          }}>
            <Pop.Trigger asChild>
              <button type="button" className="group ml-1 inline-flex h-8 shrink-0 items-center gap-2 rounded-lg bg-[#414246] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#343539] aria-expanded:bg-[#303134]">
                <MessagesSquare aria-hidden className="size-4 text-white/85" />
                <span className="max-lg:sr-only">Chats &amp; projects</span>
                <ChevronDown aria-hidden className="size-3.5 text-white/75 transition-transform group-data-[state=open]:rotate-180" />
              </button>
            </Pop.Trigger>
            <Pop.Portal>
              <Pop.Content align="start" collisionPadding={12} sideOffset={10} aria-label="Chats and projects"
                className="ag-rail z-40 rounded-2xl">
                <label className="mx-3 mt-3 flex h-10 shrink-0 items-center gap-2.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 focus-within:border-secondary/70">
                  <Search aria-hidden className="size-4 shrink-0 text-white/60" />
                  <input type="search" aria-label="Search chats and projects" placeholder="Search chats and projects"
                    autoComplete="off" value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-[13px] text-white placeholder:text-white/55 focus:outline-none" />
                </label>
                <div className="ag-rail-scroll">
                  {(showPersonal || !!projects?.length) && (
                    <div>
                      <div className="ag-rail-head">
                        <p className="ag-label">Projects{setup.access?.limits.projects != null && ` · ${setup.projects.length}/${setup.access.limits.projects}`}</p>
                        {setup.access?.limits.projects != null && setup.projects.length >= setup.access.limits.projects ? (
                          <Link href="/dashboard/settings/billing" className="text-xs font-bold text-secondary hover:underline" aria-label="Upgrade for more projects">
                            Upgrade
                          </Link>
                        ) : (
                          <button type="button" className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-secondary hover:bg-white/10"
                            aria-label="Create project" onClick={() => show("create")}>
                            <Plus aria-hidden className="size-3.5" /> New project
                          </button>
                        )}
                      </div>
                      {showPersonal && <RailRow onClick={() => void select()} current={!project && !chat} icon={Folder}>Personal library</RailRow>}
                      {projects?.map((p) => (
                        <RailRow key={p._id} current={p._id === project} icon={Folder} onClick={() => void select(undefined, p._id)}>
                          {p.title + (setup.editable && !setup.editable.includes(p._id) ? " · Read only" : "")}
                        </RailRow>
                      ))}
                    </div>
                  )}
                  {(!filter || !!recent?.length) && (
                    <div className="ag-rail-head">
                      <p className="ag-label">{filter ? "Matching chats" : current ? "Project chats" : "Recent chats"}</p>
                    </div>
                  )}
                  {!recent?.length && (!filter || (!showPersonal && !projects?.length)) && (
                    <p role="status" className="px-2.5 py-3 text-[13px] text-white/65">{filter ? "No matching chats or projects" : "No chats yet"}</p>
                  )}
                  {recent?.map((c) => (
                    <ChatRow
                      key={c._id}
                      chat={c}
                      current={c._id === chat?.chat._id}
                      locked={!!(c.project && setup.editable && !setup.editable.includes(c.project))}
                      onOpen={() => void select(c)}
                      onRename={(title) => renameChat(c, title)}
                      onDelete={() => deleteChat(c)}
                    />
                  ))}
                </div>
                <div className="ag-rail-foot">
                  <RailRow onClick={() => launch("assistant_activity")} icon={ChartNoAxesColumn}>Activity</RailRow>
                  <RailRow onClick={() => show("coaching")} icon={MessagesSquare}>Coaching &amp; history</RailRow>
                  <RailRow onClick={() => show("library")} icon={History}>Saved conversations</RailRow>
                </div>
              </Pop.Content>
            </Pop.Portal>
          </Pop.Root>
        )}
      </div>
      <div className="flex flex-none items-center gap-2.5">
        {setup && (
          <button type="button" aria-label="New chat" disabled={busy} onClick={() => void select(undefined, project)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-secondary px-3 text-[13px] font-bold text-primary br-plain-press disabled:opacity-50">
            <SquarePen className="size-4" aria-hidden />
            <span className="max-lg:sr-only">New chat</span>
          </button>
        )}
        {current && (
          <button type="button" aria-label="Project settings" className={cn(OUTLINE, "max-sm:hidden")} onClick={() => show("edit")}>
            <Settings2 className="h-3.5 w-3.5" aria-hidden />
            <span className="max-xl:sr-only">Project settings</span>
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
        <NotificationBell />
      </div>
    </header>
  );
  if (!setup)
    return (
      <div className="relative flex h-dvh flex-col overflow-hidden bg-[#f6f6f6]">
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
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#f6f6f6]">
      {header}
      <main className={cn("min-h-0 flex-1 bg-[#f7f8f2]", active && "p-4")}>
        <div className={cn("rww-agent", active && "expanded")}>
          <section className={cn("ag-card ag-chat-area", empty && "ag-empty")}>
            <div className="ag-flow px-4 lg:px-8" hidden={empty}>
              {chat?.turns.map((t, index) => {
                // Older conversations may already contain a request for an internal ID.
                const oldIdRequest = !t.actions.length && /\bproject[ _-]?(?:ids?|identifiers?)\b/i.test(t.text);
                // The reply in this room replaces the picker instead of repeating the question.
                if (t.projectChoice === "pick" || oldIdRequest) {
                  const next = chat.turns[index + 1];
                  if ((next ? next.prompt : sending) === t.prompt) return null;
                }
                const pending = t.actions.flatMap((_, i) => (t.results[i] ? [] : [i]));
                return (
                  <div key={t._id} className="flex flex-col gap-5">
                    <UserMessage text={t.prompt} />
                    <div className="flex items-start gap-2.5">
                      <LogoMini aria-hidden className="mt-0.5 h-7 w-7 flex-none" />
                      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                        {oldIdRequest && /\bnotifications?\b/i.test(t.prompt) ? (
                          <button type="button" className={cn(OUTLINE, "self-start")} disabled={busy || readOnly}
                            onClick={() => void ask("Check my notifications", { name: "notifications", args: {} })}>
                            Check my notifications
                          </button>
                        ) : t.projectChoice || oldIdRequest ? projectOptions(t, setup) : t.text && (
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
              {sending && <UserMessage text={sending} />}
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

            <div className="ag-compose px-4 lg:px-8">
              {empty && (
                <div className="mb-7 text-center">
                  <div aria-hidden className="mx-auto flex size-[170px] items-center justify-center">
                    <Lottie src="/Lottie/neobrutalism/Search_Browser_lottie.json" autoplay loop speed={0.63} style={{ width: 170, height: 170 }} />
                  </div>
                  <h2 className="break-words text-[28px] font-bold leading-tight tracking-tight text-primary xl:text-[32px]">
                    {current ? current.title : "What can I help you with?"}
                  </h2>
                  {current?.instructions && <p className="mt-2 break-words text-sm text-black/60">{current.instructions}</p>}
                </div>
              )}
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
                className="rounded-2xl bg-white p-3 br-shadow"
                onSubmit={(e) => {
                  e.preventDefault();
                  void ask(prompt);
                }}>
                  <textarea
                    rows={empty ? 2 : 1}
                    autoComplete="off"
                    disabled={readOnly}
                    placeholder={empty ? "Ask about your job search or paste a job link…" : "Message Agent…"}
                    aria-label="Message Agent"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    className={cn("block max-h-[9rem] w-full resize-none bg-transparent px-2 pb-3 pt-1 text-[15px] leading-6 text-primary [field-sizing:content] placeholder:text-black/50 focus:outline-none disabled:cursor-not-allowed",
                      empty ? "min-h-[78px]" : "min-h-[44px]")}
                  />
                  <div className="flex items-center gap-2">
                    <button type="button" className={CHIP} onClick={() => show("tools")}>
                      <Layers className="size-3.5" aria-hidden /> Tools
                    </button>
                    <button type="submit" disabled={readOnly || busy || !prompt.trim()} aria-label="Send" title="Send"
                      className="ml-auto inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary br-plain-press disabled:cursor-not-allowed disabled:bg-[#f1f2ed] disabled:text-black/45">
                      <ArrowUp className="size-5" strokeWidth={2.5} />
                    </button>
                  </div>
              </form>
              {empty && (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {shortcuts.map(([name, title, Icon]) => (
                    <button key={name} type="button" className={cn(OUTLINE, "h-9 gap-2 px-3.5 text-[13px]")}
                      disabled={readOnly} onClick={() => launch(name)}>
                      <Icon className="size-4" aria-hidden />{title}
                    </button>
                  ))}
                </div>
              )}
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

          <dialog ref={dialog} onCancel={() => setPanel("")} className={panel === "tools" ? "ag-picker" : undefined}
            aria-label={panel === "tools" ? "Tools" : "Agent controls"}>
            {panel === "tools" ? (
              <ToolPicker tools={setup.tools} launch={launch} settings={() => show("settings")} close={() => setPanel("")}
                fitLeft={setup.access?.limits.fit == null ? undefined : Math.max(0, setup.access.limits.fit - setup.access.fitUsed)} />
            ) : (
            <div className="flex items-center justify-between gap-2">
              {panel === "settings" || panel === "form" ? (
                <button type="button" className="ag-close" onClick={() => show("tools")}><ChevronDown className="rotate-90" size={15} />All tools</button>
              ) : <strong className="text-[15px]">RemoteWorldwide Agent</strong>}
              <button className="ag-close" onClick={() => setPanel("")} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            )}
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
          </dialog>
        </div>
      </main>
    </div>
  );
}
