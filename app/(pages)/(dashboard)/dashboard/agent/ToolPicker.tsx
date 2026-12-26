import { useRef, useState } from "react";
import {
  ArrowLeft, BriefcaseBusiness, ChevronRight, FileText, Layers, LockKeyhole,
  MessagesSquare, Mic, Search, SlidersHorizontal, UserRound, X,
} from "lucide-react";
import { label, type Tool } from "./tools";

const groups = [
  {
    title: "Find jobs", icon: Search, hint: "Search, saved jobs and alerts",
    tools: ["search_jobs", "list_saved", "save_job", "import_job", "import_status", "research_more_jobs", "opportunity_radar", "configure_alerts", "stop_alerts", "list_routines"],
  },
  {
    title: "Applications", icon: BriefcaseBusiness, hint: "Track applications, follow up and review progress",
    tools: ["application_tracker", "record_application", "prepare_application", "application_progress", "application_rescue", "application_intelligence", "application_autopsy", "weekly_report", "weekly_strategy"],
  },
  {
    title: "CVs & cover letters", icon: FileText, hint: "Browse your CVs, tailor a resume or write a letter",
    tools: ["resume_library", "tailor_resume", "bulk_tailor_resumes", "write_letter", "estimate_experience", "career_review"],
  },
  {
    title: "Interviews & offers", icon: Mic, hint: "Practice interviews, check salaries and compare offers",
    tools: ["start_interview_prep", "interview_brief", "salary_benchmark", "compare_offers"],
  },
  {
    title: "Companies & contacts", icon: MessagesSquare, hint: "Research employers, find referrals and draft outreach",
    tools: ["research_employer", "hiring_profile", "watch_score", "find_referrals", "contact_email", "outreach_draft", "block_outreach"],
  },
  {
    title: "Profile & activity", icon: UserRound, hint: "Preferences, achievements and notifications",
    tools: ["career_profile", "set_search_profile", "career_memory", "propose_achievement", "notifications", "assistant_activity"],
  },
];

const names: Record<string, string> = {
  list_saved: "Saved jobs", list_routines: "Search routines", configure_alerts: "Set up job alerts",
  resume_library: "My CVs", tailor_resume: "Tailor a CV", bulk_tailor_resumes: "Tailor multiple CVs",
  write_letter: "Write a cover letter", application_rescue: "Draft follow-ups",
  application_intelligence: "Analyze application results", application_autopsy: "Review unsuccessful applications",
  set_search_profile: "Edit job preferences", career_memory: "Saved achievements", propose_achievement: "Add an achievement",
  assistant_activity: "Agent activity", contact_email: "Find a contact’s email", watch_score: "Hiring score alerts",
};

function displayName(name: string) {
  return names[name] ?? label(name).replace(/^./, c => c.toUpperCase());
}

function cost(tool: Tool) {
  if (tool.locked) return <><LockKeyhole size={12} />{displayName(tool.requiredPlan || "pro")}</>;
  if (!tool.price) return null;
  return `${tool.price} credit${tool.price === 1 ? "" : "s"}${tool.name === "bulk_tailor_resumes" ? " each" : ""}`;
}

type Props = {
  tools: Tool[];
  launch: (name: string) => void;
  settings: () => void;
  close: () => void;
  fitLeft?: number;
};

export function ToolPicker({ tools, launch, settings, close, fitLeft }: Props) {
  const [group, setGroup] = useState<typeof groups[number]>();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const byName = new Map(tools.map(tool => [tool.name, tool]));
  const entries = groups.map(g => ({
    ...g, entries: g.tools.map(key => byName.get(key)).filter((t): t is Tool => !!t),
  }));
  // New tools remain browsable before they have a dedicated group.
  const extra = tools.filter(t => !groups.some(g => g.tools.includes(t.name)));
  if (extra.length) entries.push({ title: "Other tools", icon: Layers, hint: "More Agent actions", tools: extra.map(t => t.name), entries: extra });
  const results = term
    ? tools.filter(t => [displayName(t.name), label(t.name), t.description].join(" ").toLowerCase().includes(term))
    : entries.find(g => g.title === group?.title)?.entries ?? [];
  const showingTools = !!term || !!group;

  function navigate(next?: typeof group) {
    setGroup(next);
    setQuery("");
    input.current?.focus();
  }

  return (
    <>
      <div className="flex items-center gap-3 px-1 pb-4">
        {showingTools ? (
          <button type="button" className="ag-icon" aria-label="All tools" onClick={() => navigate()}><ArrowLeft size={18} /></button>
        ) : (
          <span className="grid size-8 place-items-center rounded-lg border border-primary bg-secondary shadow-[2px_2px_0_#222325]"><Layers size={17} /></span>
        )}
        <h2 className="min-w-0 flex-1 text-lg font-bold leading-tight">{term ? "Search tools" : group?.title ?? "Tools"}</h2>
        <button type="button" className="ag-icon" aria-label="Spending limits" title="Spending limits" onClick={settings}><SlidersHorizontal size={17} /></button>
        <button type="button" className="ag-icon" aria-label="Close" onClick={close}><X size={18} /></button>
      </div>
      <div className="mx-1 flex items-center gap-2.5 rounded-xl border border-black/15 bg-[#f7f8f3] px-3 focus-within:border-primary">
        <Search size={16} aria-hidden className="shrink-0 text-black/55" />
        <input ref={input} type="search" autoFocus aria-label="Search all tools" placeholder="Search all tools" className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-black/50"
          value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      <div key={term || group?.title} className="ag-options mt-3 min-h-0 overflow-y-auto overscroll-contain">
        {!showingTools && entries.filter(g => g.entries.length).map(g => (
          <button type="button" className="ag-choice" key={g.title} onClick={() => navigate(g)}>
            <span className="ag-symbol"><g.icon size={17} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{g.title}</span>
              <span className="block text-xs leading-5 text-black/60">{g.hint}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-black/45" />
          </button>
        ))}
        {showingTools && results.map(t => {
          const Icon = groups.find(g => g.tools.includes(t.name))?.icon ?? Layers;
          return (
            <button type="button" key={t.name} className="ag-choice" onClick={() => launch(t.name)}>
              <Icon size={16} className="shrink-0 text-black/60" />
              <span className="min-w-0 flex-1 text-sm font-medium">{displayName(t.name)}</span>
              <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-black/60">{cost(t)}</span>
              <ChevronRight size={15} className="shrink-0 text-black/45" />
            </button>
          );
        })}
        {showingTools && !results.length && (
          <div className="py-8 text-center text-sm">
            <p>No matching tools</p>
            <button type="button" className="mt-2 font-semibold underline underline-offset-4" onClick={() => navigate()}>Browse all tools</button>
          </div>
        )}
      </div>
      {fitLeft != null && group?.title === "CVs & cover letters" &&
        <p className="px-2 pt-3 text-xs text-black/60">{fitLeft} resume fit checks left this month</p>}
    </>
  );
}
