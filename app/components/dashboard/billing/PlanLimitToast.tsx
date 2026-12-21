"use client";

// Their agent tried to add a next best action past their plan's limit (owner, 2026-12-21). The
// backend leaves a "plan.limit" line in the bell, at most once a month, and mails them; this turns
// that line into a toast, once per notice, with the way to upgrade. It reads the bell's own polled
// query, so it adds no request.

import { useEffect, type FC } from "react";
import { toast } from "sonner";
import { useNotificationsQuery } from "@/hooks/queries/useNotificationsQuery";
import { usePlanGate } from "./UpgradeModal";

const SHOWN_KEY = "rww:plan-limit-toasts";

const shownIds = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SHOWN_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
};

const PlanLimitToast: FC = () => {
  const { data } = useNotificationsQuery();
  const { openUpgrade } = usePlanGate();

  useEffect(() => {
    const notice = data?.items.find((item) => item.kind === "plan.limit" && !item.read);
    if (!notice) return;
    const shown = shownIds();
    if (shown.includes(notice.id)) return;
    try {
      localStorage.setItem(SHOWN_KEY, JSON.stringify([...shown, notice.id].slice(-12)));
    } catch {
      // No storage: it may show again on the next load, which is better than never.
    }
    toast(notice.title, {
      description: notice.body,
      duration: 12_000,
      action: {
        label: "Upgrade to Basic",
        onClick: () => openUpgrade({ kind: "plan", message: notice.body, requiredPlan: "basic", brief: true }),
      },
    });
  }, [data, openUpgrade]);

  return null;
};

export default PlanLimitToast;
