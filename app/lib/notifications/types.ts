// The notification wire contract, mirroring `notificationSerializers.ts` in the backend.

export type NotificationKind =
  | "pod.joined"
  | "pod.left"
  | "pod.owner-changed"
  | "pod.inactivity-warning"
  | "pod.removed"
  | "pod.deleted"
  | "pod.rotated"
  // Someone downvoted a pod goal, so it is under review; links to /dashboard/pod?goal=<id>.
  | "pod.goal-review"
  // A reviewer put you in front of a company, or the company sent its questions.
  | "recommendation.created"
  | "recommendation.questions"
  // A streak gift did what it promised: a day of Pro started (/dashboard/prep), a priority intro
  // is waiting (/dashboard/recommend) or was made (/dashboard/recommend/<id>), a rewrite is ready
  // (/dashboard/resume).
  | "hiring.score" | "hiring.listing" | "agent.report" | "application.agent"
  | "gift.redeemed"
  // Their agent tried to add a next best action past their plan's limit; links to Billing and is
  // also shown as a toast (PlanLimitToast).
  | "plan.limit";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Where clicking it goes. Null for anything with nowhere left to point. */
  href: string | null;
  /** Rendered server-side, like the pod feed's timestamps, so the two read alike. */
  time: string;
  read: boolean;
}

export interface NotificationFeed {
  items: NotificationItem[];
  /** Drives the badge. Counted server-side against an index rather than derived from `items`,
   *  which is only the most recent page. */
  unreadCount: number;
}
