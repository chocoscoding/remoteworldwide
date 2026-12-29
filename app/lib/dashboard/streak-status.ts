/** Presentation only: counts and protection still come from the server. */
export function streakStatus(input: {
  current: number;
  loggedToday: boolean;
  freezeReady: boolean;
  hired: boolean;
  goals: { paused: boolean; restDays: number[]; restDaysBefore?: number[] | null; restDaysFrom?: string | null };
  todayKey: string;
}) {
  const { current, loggedToday, freezeReady, hired, goals, todayKey } = input;
  const restDays = goals.restDaysFrom && todayKey < goals.restDaysFrom ? (goals.restDaysBefore ?? goals.restDays) : goals.restDays;
  const weekday = (new Date(`${todayKey}T12:00:00Z`).getUTCDay() + 6) % 7;
  if (hired) return { label: "Completed", detail: "You landed the role. Your streak is saved.", urgent: false };
  if (loggedToday) return { label: "Secured today", detail: "Today counts. Come back tomorrow.", urgent: false };
  if (goals.paused) return { label: "Reminders paused", detail: "Reminders are paused. Streaks still count.", urgent: false };
  if (restDays.includes(weekday)) return { label: "Rest day", detail: "Today is a rest day. Nothing to log.", urgent: false };
  if (current === 0) return { label: "Start a streak", detail: "Log an application to start your streak.", urgent: false };
  if (freezeReady) return { label: "Earn today", detail: `Your ${current}-day run needs today's action. Log an application today.`, urgent: false };
  return { label: "At risk", detail: `Log an action today. No freeze is available.`, urgent: true };
}
