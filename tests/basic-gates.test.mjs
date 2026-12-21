// The Basic gates (owner, 2026-10-01): the career coach, talking it through by
// voice (the coach and Ask about a job; typed Ask about a job stays free), a
// coach plan on the daily plan and the job-search pod start at Basic, and Free
// keeps one cover letter. Streaks stay on Free. Since 2026-10-15 Free gets every
// one of them a little each month (`freeMonthly`) except the pod, and the daily
// plan itself is open to all. Being recommended to partner companies moved to
// Ultra on 2026-10-26 (ULTRA_GATES), with no free one below it. Since
// 2026-12-21 Free keeps five open next best actions, the coach's included, and
// the sixth gets the short "Upgrade to Basic" popup, with no lock up front.
//
// Checked here: each lock on the site names the same plan, in the same words,
// as the refusal behind it (app/lib/settings/planGates.ts against the AI
// service's planService and the backend's requirePlan, where those repos are
// checked out beside this one); every screen that offers one of these features
// reads its lock; a stale page that is refused anyway is handled (the plan
// failure kinds and the upgrade popup); and the talk state says the plan
// problem calmly with nothing to retry.
//
//   npm test        (node --test --experimental-strip-types tests/)
//
// Same loader as plans.test.mjs. Only modules Node can load as written are
// imported (planGates.ts and talkState.ts carry types only); the API clients
// use TypeScript parameter properties, which strip-only mode cannot run, so
// their handling of a refusal is checked in their source.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const target = specifier.startsWith("@/") ? new URL(specifier.slice(2), ROOT).href : specifier;
    const isPath = target.startsWith(".") || target.startsWith("file:");
    if (isPath && !/\.[cm]?[jt]sx?$/.test(target)) {
      const base = new URL(target, context.parentURL);
      for (const ext of [".ts", ".tsx", "/index.ts"]) {
        const candidate = new URL(base.href + ext);
        if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(target, context);
  },
});

const { BASIC_GATES, FREE_ALLOWANCE_GATES, ULTRA_GATES } = await import("../app/lib/settings/planGates.ts");
const { TALK_PROBLEM_KINDS, problemAction, problemCopy } = await import("../app/lib/voice/talkState.ts");
const { ELIGIBILITY_REQUIREMENTS } = await import("../app/lib/recommendations/types.ts");

const site = (path) => readFileSync(fileURLToPath(new URL(path, ROOT)), "utf8");
const sibling = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const AI = sibling("remoteworldwideai/src/services/");
const BACKEND = sibling("remoteworldwidebackend/src/");
const ai = (file) => readFileSync(`${AI}${file}`, "utf8");
const backend = (file) => readFileSync(`${BACKEND}${file}`, "utf8");

/** How both services finish a refusal: "<feature> is on Basic and up." */
const sentence = (feature) => `${feature} is on Basic and up.`;

describe("the Basic gates", () => {
  it("all start at Basic", () => {
    for (const [name, gate] of Object.entries(BASIC_GATES)) assert.equal(gate.plan, "basic", name);
  });

  it("allow monthly previews except planning, the pod and saved letter limits", () => {
    for (const [name, gate] of Object.entries(BASIC_GATES)) {
      if (["pod","coverLetters"].includes(name)) assert.equal(gate.freeMonthly, 0, name);
      else assert.ok(gate.freeMonthly > 0, name);
    }
  });

  it("are read by every screen that offers them", () => {
    for (const [file, gates] of [
      ["app/(pages)/(dashboard)/dashboard/coach/Client.tsx", ["coach", "voice"]],
      ["app/(pages)/(dashboard)/dashboard/jdqa/Client.tsx", ["voice"]],
      ["app/components/dashboard/pod/PodLocked.tsx", ["pod"]],
      ["app/components/dashboard/modals/ShareWinModal.tsx", ["pod"]],
      ["app/components/dashboard/tracker/JobTimelineDialog.tsx", ["pod"]],
      ["app/(pages)/(dashboard)/dashboard/cover/Client.tsx", ["coverLetters"]],
      ["app/(pages)/(dashboard)/dashboard/apply/steps/CoverStep.tsx", ["coverLetters"]],
    ]) {
      const source = site(file);
      for (const gate of gates) assert.ok(source.includes(`BASIC_GATES.${gate}`), `${file} no longer reads BASIC_GATES.${gate}`);
    }
    for (const file of ["app/(pages)/(dashboard)/dashboard/recommend/Client.tsx", "app/(pages)/(dashboard)/dashboard/recommend/[id]/Client.tsx"]) {
      assert.ok(site(file).includes("ULTRA_GATES.recommendations"), `${file} no longer reads ULTRA_GATES.recommendations`);
    }
  });

  it("never lock next best actions up front: Free adds five, the service refuses the sixth briefly", () => {
    assert.equal(BASIC_GATES.dailyPlan, undefined);
    for (const file of [
      "app/components/dashboard/plan/PlanPanel.tsx",
      "app/(pages)/(dashboard)/dashboard/Client.tsx",
      "app/components/dashboard/plan/AddToPlanButton.tsx",
      "app/components/dashboard/coach/ProposalCard.tsx",
      "app/components/dashboard/prep/report/FixChecklist.tsx",
    ]) {
      assert.doesNotMatch(site(file), /usePlanLock|PlanLockNote|comes with Basic/, file);
    }
    assert.match(site("app/lib/api/core.ts"), /reason\?\.brief === true/);
    assert.match(site("app/components/dashboard/billing/UpgradeModal.tsx"), /detail\.brief === true/);
    assert.match(site("app/components/dashboard/DashboardShell.tsx"), /<PlanLimitToast \/>/);
    assert.match(site("app/components/dashboard/billing/PlanLimitToast.tsx"), /item\.kind === "plan\.limit"/);
  });

  it("put recommendations on Ultra, locked up front with no free one below it", () => {
    assert.deepEqual(ULTRA_GATES.recommendations, { plan: "ultra", message: "Being recommended to partner companies is on Ultra.", freeMonthly: 0 });
    assert.equal(BASIC_GATES.recommendations, undefined);
  });

  it("keep the mic: Talk below Basic opens the upgrade popup instead of starting a call", () => {
    for (const file of ["app/(pages)/(dashboard)/dashboard/coach/Client.tsx", "app/(pages)/(dashboard)/dashboard/jdqa/Client.tsx"]) {
      assert.match(site(file), /if \(voiceLock\.locked\) \{\s*voiceLock\.upgrade\(\);\s*return;\s*\}/, file);
    }
  });

  it("read nothing they would be refused: the pod and the list are only fetched at their plan", () => {
    // The plan is read on every tier (Free keeps five next best actions).
    assert.ok(site("app/(pages)/(dashboard)/dashboard/Client.tsx").includes("useTasks(planPeriod)"));
    assert.ok(site("app/components/dashboard/plan/AddToPlanButton.tsx").includes("useTasks(period)"));
    assert.ok(site("app/components/dashboard/modals/ShareWinModal.tsx").includes("usePodOverview({ enabled: open && !podLock.locked })"));
    // Below Ultra only for someone holding a redeemed priority intro (a streak gift), which the backend admits.
    const recommend = site("app/(pages)/(dashboard)/dashboard/recommend/Client.tsx");
    assert.ok(recommend.includes("const locked = lock.locked && !holdsPriorityIntro(gifts);") && recommend.includes("useRecommendations({ enabled: !locked })"));
    // The pod's first paint is the server's: a refusal there is the locked screen, not an error page.
    const page = site("app/(pages)/(dashboard)/dashboard/pod/page.tsx");
    assert.ok(page.includes('error.code === "plan_required"') && page.includes("<PodLocked />"));
  });

  it("send nothing on their own that would be refused: a win's pod post, a report's plan tasks", () => {
    // A win is still logged and celebrated on Free; only the pod post is left out.
    assert.ok(site("app/components/dashboard/win/WinProvider.tsx").includes("if (!podLock.locked) recordJobWin.mutate("));
    assert.ok(site("app/components/dashboard/win/WinLogDialog.tsx").includes("usePlanLock(BASIC_GATES.pod)"));
    // A report adds nothing to the plan by itself (owner, 2026-10-04: an explicit "Add all to my plan" only).
    // On Free it adds while there is room among the five; past them the refusal opens the popup.
    assert.ok(!/autoPlan|AUTO_PLAN/.test(site("app/components/dashboard/prep/PrepReport.tsx")));
    assert.match(site("app/components/dashboard/prep/report/FixChecklist.tsx"), /isPlanRefusal\(error\) \? null/);
  });
});

describe("a stale page refused anyway", () => {
  it("is a calm plan failure in the coach, not a red one, and opens the popup", () => {
    const coach = site("app/lib/coach/api.ts");
    assert.match(coach, /if \(error\.code === "plan_required"\) return \{ kind: "plan", message, retryable: false, retryAt: null \};/);
    assert.match(coach, /if \(code === "plan_required"\) signalPlanLimit\(/);
    assert.ok(site("app/(pages)/(dashboard)/dashboard/coach/Client.tsx").includes('failure.kind === "plan"'));
  });

  it("is a plan failure for a cover letter, with the way to upgrade beside it", () => {
    assert.match(site("app/lib/cover/api.ts"), /if \(error\.code === "plan_required"\) return \{ kind: "plan", message: error\.message, retryable: false \};/);
    assert.ok(site("app/(pages)/(dashboard)/dashboard/cover/Client.tsx").includes('failure.kind === "plan"'));
    assert.ok(site("app/(pages)/(dashboard)/dashboard/apply/steps/CoverStep.tsx").includes('cover.failure.kind === "plan"'));
  });

  it("is a plan problem for a voice call, which opens the popup and offers nothing to retry", () => {
    const voice = site("app/lib/voice/conversations.ts");
    assert.match(voice, /if \(error\.code === "plan_required"\) signalPlanLimit\(/);
    assert.match(voice, /if \(error instanceof BackendError && error\.code === "plan_required"\) return \{ kind: "plan" \};/);
    assert.ok(TALK_PROBLEM_KINDS.includes("plan"));
    assert.equal(problemCopy({ kind: "plan" }), "Talking it through is on Basic and up. Type instead");
    assert.equal(problemAction({ kind: "plan" }), null);
  });
});

describe("recommendations' checklist", () => {
  it("carries the plan as a requirement, linked to Billing", () => {
    assert.equal(ELIGIBILITY_REQUIREMENTS.at(-1), "plan");
    assert.match(site("app/components/dashboard/recommend/EligibilityCard.tsx"), /plan: \{ href: "\/dashboard\/settings\/billing", place: "Billing" \}/);
  });
});

describe("the AI service's refusals (remoteworldwideai)", { skip: !existsSync(AI) }, () => {
  it("are the coach's, voice's and the coach plan's, in the site's words", () => {
    const coach = ai("coachService.ts");
    const feature = /const COACH_FEATURE = "([^"]+)";/.exec(coach)?.[1];
    assert.ok(feature, "coachService.ts no longer names COACH_FEATURE");
    assert.equal(sentence(feature), BASIC_GATES.coach.message);
    assert.equal((coach.match(/requireTierOrFree\(uid, "basic", COACH_FEATURE, "coach"\)/g) ?? []).length, 2, "the coach is gated at a new session and at a turn");
    // The coach's plan has no gate of its own: the backend's "plan-limit" answer is the refusal.
    assert.doesNotMatch(coach, /planAccept/);
    assert.match(coach, /rejection\.reason === "plan-limit"/);
    assert.match(ai("voiceConversationService.ts"), /requireTierOrFree\(userId, "basic", "Talking it through by voice", "voiceTalk"\)/);
    assert.equal(sentence("Talking it through by voice"), BASIC_GATES.voice.message);
  });

  it("give the same free uses a month as the site says", () => {
    const plan = ai("planService.ts");
    const free = (key) => Number(new RegExp(`\\n  ${key}: (\\d+),`).exec(plan)?.[1]);
    assert.equal(free("coach"), BASIC_GATES.coach.freeMonthly);
    assert.equal(free("voiceTalk"), BASIC_GATES.voice.freeMonthly);
    assert.ok(Number.isNaN(free("planAccept")), "planAccept is no longer a monthly allowance");
    for (const [key, gate] of Object.entries({ resumeBuild: "resumeBuild", resumeHelp: "resumeAi", prep: "prep", likelyQuestions: "likelyQuestions" })) {
      assert.equal(free(key), FREE_ALLOWANCE_GATES[gate].freeMonthly, key);
    }
  });

  it("keep one cover letter on Free, word for word", () => {
    const plan = ai("planService.ts");
    assert.ok(plan.includes(`refusal("${BASIC_GATES.coverLetters.message}", "basic", tier)`));
    assert.match(ai("coverLetterService.ts"), /PlanService\.letterLimit\(userId, held\)/);
    assert.match(ai("coverDocumentService.ts"), /PlanService\.letterLimit\(userId, count\)/);
  });

  it("leave typed Ask about a job free", () => {
    assert.doesNotMatch(ai("jobAskService.ts"), /requireTier/);
  });
});

describe("the backend's refusals (remoteworldwidebackend)", { skip: !existsSync(BACKEND) }, () => {
  it("gate the pod on Basic, Free's sixth next best action briefly, and recommendations through eligibility", () => {
    assert.ok(backend("services/planGate.ts").includes("`${feature} is on ${PLAN_NAMES[min]} and up.`"));
    assert.ok(backend("routes/pod.routes.ts").includes(`requirePlan("basic", "The job-search pod")`));
    assert.equal(sentence("The job-search pod"), BASIC_GATES.pod.message);
    assert.doesNotMatch(backend("routes/task.routes.ts"), /requirePlan/);
    assert.match(backend("types/tasks.ts"), /freeOpenPerPeriodMax: 5,/);
    assert.ok(backend("services/taskService.ts").includes("`Free keeps ${TASK_LIMITS.freeOpenPerPeriodMax} next best actions. Upgrade to Basic to add more.`"));
    assert.match(backend("services/taskService.ts"), /brief: true/);
    assert.doesNotMatch(backend("routes/recommendation.routes.ts"), /requirePlan/);
    const eligibility = backend("services/recommendationEligibility.ts");
    assert.match(eligibility, /RECOMMENDATIONS_PLAN: PlanKey = "ultra"/);
    assert.doesNotMatch(eligibility, /recommendedThisMonth/);
  });

  it("leave streaks, leaving a pod and the internal routes alone", () => {
    assert.doesNotMatch(backend("routes/streak.routes.ts"), /requirePlan/);
    assert.match(backend("routes/pod.routes.ts"), /router\.post\("\/leave", isAuthenticated, PodController\.leave\)/);
    assert.doesNotMatch(backend("routes/internal.routes.ts"), /requirePlan/);
    assert.doesNotMatch(backend("routes/internalTask.routes.ts"), /requirePlan/);
  });

  it("list the same eligibility requirements as the site", () => {
    const list = /export const ELIGIBILITY_REQUIREMENTS = \[([^\]]*)\] as const;/.exec(backend("types/recommendations.ts"))?.[1] ?? "";
    assert.deepEqual([...list.matchAll(/"([^"]+)"/g)].map((entry) => entry[1]), [...ELIGIBILITY_REQUIREMENTS]);
  });
});
