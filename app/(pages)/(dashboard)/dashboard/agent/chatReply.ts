type Data = Record<string, unknown>;
type Line = { title: string; detail?: string; meta?: string; href?: string; unread?: boolean };
export type ChatReply = { text: string; lines?: Line[]; preview?: number };

function rows(value: unknown): Data[] {
  return Array.isArray(value) ? value.filter((r) => r && typeof r === "object") : [];
}

function date(value: unknown) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return "";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Render the saved result of this turn, including any project-specific filtering.
export function chatReply(name: string, data: Data): ChatReply | null {
  switch (name) {
    case "notifications": {
      const items = rows(data.items).filter((n) => typeof n.title === "string");
      const unread = typeof data.unreadCount === "number" ? data.unreadCount : items.filter(n => !n.read).length;
      const text = unread
        ? `You have ${unread} unread notification${unread === 1 ? "" : "s"}.`
        : items.length ? "You’re all caught up. No unread notifications." : "You don’t have any notifications yet.";
      return {
        text,
        preview: Math.min(unread, 3),
        lines: items.sort((a, b) => Number(!!a.read) - Number(!!b.read)).map(n => ({
          title: String(n.title),
          unread: !n.read,
          detail: typeof n.body === "string" ? n.body : "",
          meta: typeof n.time === "string" ? n.time : "",
          href: typeof n.href === "string" && n.href.startsWith("/dashboard/") ? n.href : undefined,
        })),
      };
    }
    case "assistant_activity": {
      const activity = rows(data.activity);
      return {
        text: activity.length ? "Here’s your recent Agent activity." : "There’s no recent Agent activity.",
        lines: activity.map(a => ({
          title: String(a.tool || "Task").replaceAll("_", " ").replace(/^./, c => c.toUpperCase()),
          meta: [a.status, date(a.at), a.cost ? `Up to ${a.cost} credits` : ""].filter(Boolean).join(" · "),
          detail: typeof a.assistant === "string" ? a.assistant : "",
        })),
      };
    }
    case "career_memory": {
      const evidence = rows(data.evidence);
      return {
        text: evidence.length ? "Here are your saved achievements." : "You haven’t saved any achievements yet.",
        lines: evidence.map(e => ({
          title: String(e.summary || e.source || "Achievement"),
          meta: [e.confirmed ? "Approved" : "Needs review", date(e.createdAt)].filter(Boolean).join(" · "),
          detail: typeof e.source === "string" ? e.source : "",
        })),
      };
    }
    case "watch_score":
      return { text: data.watching ? "You’ll get updates when this employer’s hiring score changes." : "Hiring score updates for this employer are off." };
    case "stop_alerts":
      return { text: "Your job alerts and weekly strategy updates are paused." };
    case "estimate_experience":
      return typeof data.years === "number"
        ? { text: `I estimate ${data.years} ${data.years === 1 ? "year" : "years"} of experience, counting overlapping roles only once.` }
        : null;
    default:
      return null;
  }
}
