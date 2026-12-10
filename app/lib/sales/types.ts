// Shapes for the sales plan's backend routes (2026-12-09): the admin's "Grant plan", service
// requests (Ultra CV review, guarantee claims), the Pro interview guarantee and page counts.

/** Word for word wherever the guarantee is shown (billing page, terms). */
export const GUARANTEE_PROMISE =
  "Use Pro for 60 days and send 50 or more applications with a tailored resume, tracked in RemoteWorldwide. If none of them gets you an interview, Pro stays free until one does.";

export const GRANT_PLANS = ["basic", "pro", "ultra"] as const;
export type GrantPlanKey = (typeof GRANT_PLANS)[number];
export const GRANT_DAY_CHIPS = [14, 30, 60, 90] as const;
export const GRANT_DAYS_MAX = 366;
export const GRANT_REASON_MAX = 200;

export type GrantPlanResult = { planKey: string; periodStart: string; periodEnd: string; credits: number };

export type ServiceRequestKind = "cv_review" | "guarantee";
export type ServiceRequestStatus = "open" | "done";
export const SERVICE_REQUEST_NOTE_MAX = 1000;

export type ServiceRequestItem = {
  id: string;
  kind: ServiceRequestKind;
  note: string;
  resumeId: string | null;
  status: ServiceRequestStatus;
  createdAt: string;
  doneAt: string | null;
};

export type AdminServiceRequestItem = ServiceRequestItem & { user: { id: string; name: string | null; email: string | null } | null };
export type AdminServiceRequestList = { items: AdminServiceRequestItem[]; openCount: number };

export const SERVICE_REQUEST_LABELS: Record<ServiceRequestKind, string> = { cv_review: "CV review", guarantee: "Guarantee claim" };

export type GuaranteeStatus = {
  onPro: boolean;
  daysOnPro: number;
  daysNeeded: number;
  applications: number;
  applicationsNeeded: number;
  interviewed: boolean;
  eligible: boolean;
  claimed: boolean;
};

export type PageCountSummary = { days: number; total: number; top: { path: string; count: number }[] };

export type SprintStatus = { joined: boolean; tag: string };
