"use server";

// The admin half of the sales plan (2026-12-09): "Grant plan" on a user's page, the request queue
// (/heroshima/requests) and the page-count tile on /heroshima/activity. The analytics-admin pattern
// (libs/analytics-admin.ts): each action forwards the admin's own session cookie, the backend's
// isAdmin is the boundary, and requireAdminAction refuses a non-admin here first. Refusals come back
// as `{ error }` rather than thrown, since a production build hides a thrown action's message.

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/app/lib/auth/action-guards";
import { BackendError, backend, idSegment, isObjectId, type BackendInit } from "@/app/lib/backend";
import {
  GRANT_DAYS_MAX,
  GRANT_PLANS,
  GRANT_REASON_MAX,
  type AdminServiceRequestList,
  type GrantPlanResult,
  type PageCountSummary,
} from "@/app/lib/sales/types";

const admin = <T>(path: string, init: Omit<BackendInit, "session"> = {}) => backend<T>(path, { ...init, session: true });

type Result<T> = { data: T; error: null } | { data: null; error: string };

async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { data: await run(), error: null };
  } catch (error) {
    if (error instanceof BackendError) return { data: null, error: error.message || `The backend answered ${error.status}` };
    throw error;
  }
}

export const grantPlan = async (input: { userId: string; planKey: string; days: number; reason: string }): Promise<Result<GrantPlanResult>> => {
  await requireAdminAction();
  const days = Math.floor(Number(input.days));
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!isObjectId(input.userId)) return { data: null, error: "That user id is not valid" };
  if (!(GRANT_PLANS as readonly string[]).includes(input.planKey)) return { data: null, error: "Pick Basic, Pro or Ultra" };
  if (!(days >= 1 && days <= GRANT_DAYS_MAX)) return { data: null, error: `Days must be 1 to ${GRANT_DAYS_MAX}` };
  if (!reason || reason.length > GRANT_REASON_MAX) return { data: null, error: `A reason is required, up to ${GRANT_REASON_MAX} characters` };
  const result = await attempt(() =>
    admin<GrantPlanResult>("/admin/billing/grant", { method: "POST", body: { userId: input.userId, planKey: input.planKey, days, reason } }),
  );
  if (!result.error) revalidatePath(`/heroshima/users/${input.userId}`);
  return result;
};

export const listServiceRequests = async (status: "open" | "done" | "all" = "open") => {
  await requireAdminAction();
  const filter = status === "done" || status === "all" ? status : "open";
  return admin<AdminServiceRequestList>(`/admin/service-requests?status=${filter}`);
};

/** The nav badge: how many requests are waiting. Never throws; a miss shows no badge. */
export const openServiceRequestCount = async (): Promise<number> => {
  try {
    await requireAdminAction();
    return (await admin<AdminServiceRequestList>("/admin/service-requests?status=open")).openCount;
  } catch {
    return 0;
  }
};

/** A row's "Mark done": a plain `<form action>` from the server-rendered queue. */
export async function markServiceRequestDone(formData: FormData): Promise<void> {
  await requireAdminAction();
  const id = String(formData.get("id") ?? "");
  if (!isObjectId(id)) return;
  await admin(`/admin/service-requests/${idSegment(id)}/done`, { method: "POST" });
  revalidatePath("/heroshima/requests");
}

export const getPageCounts = async (days = 30) => {
  await requireAdminAction();
  const span = Math.min(366, Math.max(1, Math.floor(Number(days)) || 30));
  return attempt(() => admin<PageCountSummary>(`/admin/analytics/page-counts?days=${span}`));
};
