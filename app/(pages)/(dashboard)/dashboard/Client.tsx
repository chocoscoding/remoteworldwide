"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, ChevronRight, Mail, MessageCircle, Mic, PanelsTopLeft, Plus, Send, Target, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import DashCard from "@/app/components/dashboard/ui/DashCard";
import StickerButton from "@/app/components/dashboard/ui/StickerButton";
import ProgressBar from "@/app/components/dashboard/ui/ProgressBar";
import StreakPill from "@/app/components/dashboard/streak/StreakPill";
import NotificationBell from "@/app/components/dashboard/notifications/NotificationBell";
import AtRiskBanner from "@/app/components/dashboard/streak/AtRiskBanner";
import ProofOfProgress from "@/app/components/dashboard/ProofOfProgress";
import { YourSearchNudge } from "@/app/components/onboarding/YourSearchCard";
import { useActivity } from "@/app/components/dashboard/activity/ActivityProvider";
import { ACTION_KINDS } from "@/app/lib/dashboard/activity";
import { fromDayKey, addDays, weekdayIndex } from "@/app/lib/dashboard/streak";
import HomeGoals from "./HomeGoals";
import { useTracker } from "@/app/components/dashboard/tracker/TrackerProvider";
import JobTimelineDialog from "@/app/components/dashboard/tracker/JobTimelineDialog";
import RecentApplications from "./RecentApplications";
import WeeklyLandscape from "./WeeklyLandscape";
import { comparePlanRows, taskHref } from "@/app/lib/tasks/api";
import { periodOf, type TaskItem, type TaskSourceKind } from "@/app/lib/tasks/types";
import { useMarkTasksSeen } from "@/hooks/mutations/useTaskMutations";
import { useApplicationSummary, useApplications, useGoals } from "@/hooks/queries/useApplicationsQuery";
import { useTasks } from "@/hooks/queries/useTasksQuery";

const ROW = "group/row flex min-h-12 w-full items-center gap-3 py-2.5 text-left text-sm leading-5";
const CHEVRON = "ml-auto size-4 shrink-0 self-center text-primary opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-visible/row:opacity-100";
const HABIT_ICONS = { application: Send, "follow-up": Mail, message: MessageCircle, prep: Mic, "status-change": PanelsTopLeft };
const NEXT_ACTIONS_LIMIT = 3;
const FULL_PLAN_HREF = "/dashboard/coach";

const SOURCE_LINE: Record<TaskSourceKind, string> = {
  user: "Added by you",
  coach: "Agreed with your coach",
  prep: "From interview prep",
  ats: "From the ATS scorer",
  "follow-up": "A follow-up that's due",
  application: "From your tracker",
  system: "From Remote Worldwide",
};

/** A task a service added that hasn't been on screen yet. A task the user writes is seen as it's written. */
const isUnseen = (task: TaskItem) => task.createdBy === "service" && task.seenAt === null;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "Mon 21 — Sun 27 Sep": the Monday-to-Sunday week containing `todayKey`, the
 * user's own today as the server counts it. The month is named once when the
 * week stays inside it, on both ends when it straddles two.
 */
function weekRangeLabel(todayKey: string): string {
  const today = fromDayKey(todayKey);
  const monday = addDays(today, -weekdayIndex(today));
  const sunday = addDays(monday, 6);
  const sameMonth = monday.getMonth() === sunday.getMonth();
  return `Mon ${monday.getDate()}${sameMonth ? "" : ` ${MONTHS[monday.getMonth()]}`} – Sun ${sunday.getDate()} ${MONTHS[sunday.getMonth()]}`;
}

export default function HomeClient() {
  const { todayKey, goals, weeklyLogged, openLog, habitsToday, resumeSearch, streakLoading } = useActivity();
  const habitsDone = habitsToday.filter((habit) => habit.done).length;
  const { weeklyTarget, paused } = goals;

  // Use the same local week and sent-only count as the streak rewards. The
  // summary uses UTC and can include saved jobs, so only use it as a fallback.
  const summary = useApplicationSummary();
  const goalsRow = useGoals();
  const applications = useApplications();
  const loggedThisWeek = applications.data ? weeklyLogged : applications.isError ? summary.data?.weeklyGoal.loggedThisWeek : undefined;
  const goalPct = weeklyTarget > 0 ? Math.round(((loggedThisWeek ?? 0) / weeklyTarget) * 100) : 0;

  const { placed } = useTracker();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = placed.find(({ card }) => card.id === selectedId);

  // Next best actions: this month's open tasks, most important first. The month
  // is fixed when Home opens, so a render just past midnight on the 1st can't
  // swap the list for next month's.
  const [planPeriod] = useState(() => periodOf(new Date()));
  // The unfiltered list: the cache entry the plan panel and every "Add to plan"
  // button already share, rather than a second request for open tasks alone.
  const plan = useTasks(planPeriod);
  const markTasksSeen = useMarkTasksSeen();
  const { nextActions, moreOnPlan } = useMemo(() => {
    const open = (plan.data ?? []).filter((task) => task.status === "open").sort(comparePlanRows);
    return { nextActions: open.slice(0, NEXT_ACTIONS_LIMIT), moreOnPlan: Math.max(0, open.length - NEXT_ACTIONS_LIMIT) };
  }, [plan.data]);
  // Only rows on screen are marked, so a new task below the top three keeps its
  // marker until it is shown. Keyed on the ids, so an unrelated render queues nothing.
  const unseenKey = nextActions
    .filter(isUnseen)
    .map((task) => task.id)
    .join(",");
  useEffect(() => {
    if (unseenKey) markTasksSeen(unseenKey.split(","));
  }, [unseenKey, markTasksSeen]);

  // A saved plan takes precedence. Suggestions are read-only and never
  // create tasks or count as completed work.
  const due = summary.data?.followUps.find((item) =>
    placed.some(({ card, columnId }) => card.id === item.applicationId && columnId === item.stage),
  );
  const interview = placed.find(({ columnId }) => columnId === "interviewing");
  const saved = placed.find(({ columnId }) => columnId === "saved");
  const showSuggestions = plan.data && !nextActions.length && !paused && !goalsRow.isPending;
  const suggestions: ({ icon: typeof Mic; label: string; detail: string } & ({ href: string } | { cardId: string }))[] = [];
  if (interview) {
    suggestions.push({ icon: Mic, label: "Practice for your interview", detail: `${interview.card.company} · ${interview.card.title}`, href: "/dashboard/prep" });
  }
  if (due) {
    suggestions.push({ icon: Mail, label: "Review a follow-up", detail: `${due.company} · ${due.role}`, cardId: due.applicationId });
  }
  if (saved) {
    suggestions.push({ icon: PanelsTopLeft, label: "Review a saved role", detail: `${saved.card.company} · ${saved.card.title}`, cardId: saved.card.id });
  }
  if (!suggestions.length) {
    suggestions.push({ icon: Send, label: "Find a role to apply for", detail: "Browse open remote jobs", href: "/dashboard/jobs" });
  }
  suggestions.push({ icon: MessageCircle, label: "Ask for a referral", detail: "Find someone in your network", href: "/dashboard/referrals" });
  const showHabits = !paused && goalsRow.data && habitsToday.length > 0;
  const actionClass = cn(ROW, "rounded-xl px-3 first:bg-[#f3f7dc] hover:bg-[#f7f8f2] first:hover:bg-[#edf3c7]");
  const actionIcon = "grid size-8 shrink-0 place-items-center rounded-lg bg-[#f3f4ee] group-first/row:bg-secondary";
  const arrow = <ChevronRight aria-hidden className={CHEVRON} />;

  return (
    <div className="min-h-screen bg-[#f7f8f2] text-primary">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-black/10 bg-white px-5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="whitespace-nowrap text-[17px] font-bold">Your week</h1>
          <span className="truncate text-sm text-black/60">{weekRangeLabel(todayKey)}</span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <StreakPill />
          <NotificationBell />
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-5 py-6 lg:px-8">
        <AtRiskBanner />
        <YourSearchNudge />
        <section aria-label="Weekly goal" className="relative overflow-hidden rounded-2xl br-bold bg-[#222e25] px-6 py-5 text-white lg:px-8">
          <WeeklyLandscape />
          <div className="relative max-w-md lg:w-[55%]">
            <div className="flex items-center gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-secondary">
                <Target aria-hidden className="size-4" /> Weekly goal
              </h2>
              {goalsRow.data && <HomeGoals />}
            </div>
            {paused ? (
              <div className="mt-2">
                <p className="text-2xl font-bold">Your search is paused</p>
                <p className="mt-2 text-sm text-white/75">Your streak still counts while your goal is on hold.</p>
              </div>
            ) : goalsRow.isPending || (loggedThisWeek === undefined && (applications.isPending || summary.isPending)) ? (
              <div role="status" className="mt-2 h-16 animate-pulse rounded-lg bg-white/10">
                <span className="sr-only">Loading weekly progress</span>
              </div>
            ) : !goalsRow.data || loggedThisWeek === undefined ? (
              <div role="alert" className="mt-4 text-sm">
                Couldn’t load weekly progress.{" "}
                <button type="button" className="underline" onClick={() => {
                  if (!goalsRow.data) void goalsRow.refetch();
                  if (!applications.data) void applications.refetch();
                }}>Retry</button>
              </div>
            ) : (
              <>
                <p className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight tabular-nums xl:text-[32px]">
                  {loggedThisWeek} of {weeklyTarget} {weeklyTarget === 1 ? "application" : "applications"}
                  {loggedThisWeek >= weeklyTarget && <Check aria-label="Goal met" className="ml-2 inline size-6 text-secondary" />}
                </p>
                <ProgressBar value={goalPct} dark height="h-2" className="mt-3 bg-white/20" />
              </>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {paused ? (
                <StickerButton variant="secondary" onClick={resumeSearch}>Resume search</StickerButton>
              ) : (
                <Link href="/dashboard/jobs" className="inline-flex h-10 items-center gap-2 rounded-lg bg-secondary px-4 text-sm font-bold text-primary br-shadow-press br-white">
                  Explore jobs <ArrowRight aria-hidden className="size-4" />
                </Link>
              )}
              <button type="button" onClick={() => openLog()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/35 px-4 text-sm font-semibold hover:bg-white/10">
                <Plus aria-hidden className="size-4" /> Log an application
              </button>
            </div>
          </div>
        </section>

        <div className="mt-5 grid items-start gap-5 min-[1150px]:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)]">
          <RecentApplications onOpen={setSelectedId} />
          <DashCard className="min-w-0 rounded-2xl border-primary px-6 py-5 br-shadow">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight">Next best actions</h2>
              <Link href={FULL_PLAN_HREF} className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-bold br-plain-press focus-visible:border-primary focus-visible:shadow-[2px_2px_0_0_#222325]">
                {moreOnPlan ? `All ${moreOnPlan + nextActions.length} tasks` : nextActions.length ? "Open plan" : "Plan with coach"}
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
            {plan.isPending && <p role="status" className="text-sm text-black/60">Loading your plan…</p>}
            {plan.isError && !plan.data && (
              <p role="alert" className="text-sm">
                Couldn’t load your plan.{" "}
                <button type="button" onClick={() => void plan.refetch()} disabled={plan.isFetching} className="underline">Retry</button>
              </p>
            )}
            <div className="mt-3 space-y-1">
              {nextActions.map((task) => (
                <Link key={task.id} href={taskHref(task) ?? FULL_PLAN_HREF}
                  className={actionClass}>
                  <span className={actionIcon}><ListChecks aria-hidden className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold group-hover/row:text-black">{task.title}</span>
                    <span className="block truncate text-xs text-black/60">{task.detail || SOURCE_LINE[task.source.kind]}</span>
                  </span>
                  {isUnseen(task) && <span className="rounded bg-secondary px-1.5 text-xs font-semibold">New</span>}
                  {arrow}
                </Link>
              ))}
              {showSuggestions && suggestions.slice(0, 2).map((suggestion) => {
                const content = (
                  <>
                    <span className={actionIcon}><suggestion.icon aria-hidden className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{suggestion.label}</span>
                      <span className="mt-0.5 block truncate text-xs text-black/65" title={suggestion.detail}>{suggestion.detail}</span>
                    </span>
                    {arrow}
                  </>
                );
                return "cardId" in suggestion ? (
                  <button type="button" key={suggestion.label} onClick={() => setSelectedId(suggestion.cardId)} className={actionClass}>
                    {content}
                  </button>
                ) : (
                  <Link key={suggestion.label} href={suggestion.href} className={actionClass}>{content}</Link>
                );
              })}
              {paused && plan.data && !nextActions.length && (
                <p className="py-4 text-sm text-black/60">Suggestions will return when you resume your search.</p>
              )}
            </div>
            {showHabits && (
              <details className="group/habits mt-2 border-t border-black/10 pt-3.5">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold [&::-webkit-details-marker]:hidden">
                  Daily habits
                  <span className="ml-auto flex items-center gap-2.5">
                    {!streakLoading && (
                      <>
                        <ProgressBar value={(habitsDone / habitsToday.length) * 100} className="w-16 bg-black/10" height="h-1.5" fillColor="#7fb04a" />
                        <span className="text-xs font-medium text-black/60">{habitsDone} of {habitsToday.length} done</span>
                      </>
                    )}
                  </span>
                  <ChevronDown aria-hidden className="size-4 transition-transform group-open/habits:rotate-180" />
                </summary>
                <div className="mt-3 flex flex-col divide-y divide-black/10">
                  {habitsToday.map((habit) => {
                    const Icon = HABIT_ICONS[habit.kind];
                    const href = ACTION_KINDS[habit.kind].href;
                    const row = (
                      <>
                        <Icon aria-hidden className="size-4 shrink-0 text-black/55" />
                        <span className="min-w-0 flex-1 break-words leading-5">{habit.label}</span>
                        {habit.done ? (
                          <span className="grid size-5 place-items-center rounded-full bg-secondary text-primary">
                            <Check aria-hidden className="size-3.5" /><span className="sr-only">Done today</span>
                          </span>
                        ) : (
                          arrow
                        )}
                      </>
                    );
                    const cls = cn(ROW, "px-1 font-medium",
                      habit.done ? "text-black/55" : "hover:bg-[#f7f8f2]");
                    if (habit.done) return <div key={habit.id} className={cls}>{row}</div>;
                    return href ? (
                      <Link key={habit.id} href={href} className={cls}>{row}</Link>
                    ) : (
                      <button key={habit.id} type="button" onClick={() => openLog()} className={cls}>{row}</button>
                    );
                  })}
                </div>
              </details>
            )}
          </DashCard>
        </div>
        <ProofOfProgress />
        <JobTimelineDialog
          card={selected?.card ?? null}
          columnId={selected?.columnId ?? null}
          onOpenChange={(open) => { if (!open) setSelectedId(null); }}
        />
      </main>
    </div>
  );
}
