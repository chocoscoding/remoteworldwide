// What the admin's journey screen reads (remoteworldwidebackend src/types/journey.ts, the source of
// truth): GET /api/admin/analytics/journey and `journey` on one user's page.

export const JOURNEY_RANGES = ["7", "30", "90", "365", "all"] as const;
export type JourneyRange = (typeof JOURNEY_RANGES)[number];

export interface JourneySummary {
  range: string;
  from: string | null;
  to: string;
  signups: number;
  paid: number;
  tracked: number;
  /** Came from → First page → Account → Paid. Node ids are `<column key>:<label>`. */
  columns: { key: string; label: string; nodes: { id: string; label: string; count: number }[] }[];
  links: { from: string; to: string; count: number }[];
  channels: { channel: string; signups: number; paid: number }[];
  heardFrom: { answer: string; signups: number; paid: number; tracked: { channel: string; count: number }[] }[];
  others: { text: string; count: number }[];
  countries: { country: string | null; signups: number; paid: number }[];
  campaigns: { source: string | null; medium: string | null; campaign: string; signups: number; paid: number }[];
  prompts: { prompt: string; label: string; seen: number; opened: number; signedUp: number; signedIn: number; accounts: number; paid: number }[];
  countryMissing: number;
  countryAnswered: number;
}

export interface UserJourney {
  country: string | null;
  countryAt: string | null;
  heardFrom: { choice: string; other: string | null } | null;
  channel: string;
  landingArea: string;
  acquisition: {
    source: string | null;
    medium: string | null;
    campaign: string | null;
    term: string | null;
    content: string | null;
    referrer: string | null;
    landingPath: string | null;
    firstAt: string | null;
    prompt: string | null;
    promptAt: string | null;
    method: string | null;
  } | null;
  signedUpAt: string | null;
  firstPaidAt: string | null;
  firstPaidKind: string | null;
  firstPaidPlan: string | null;
  /** Everything on their way, oldest first. Absent from an older backend. */
  steps?: JourneyStep[];
}

export type JourneyStepKind = "first-visit" | "prompt" | "signed-up" | "origin" | "first-use" | "checkout" | "paid";

export interface JourneyStep {
  kind: JourneyStepKind;
  at: string;
  title: string;
  detail: string | null;
}
