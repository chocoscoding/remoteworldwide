// What the admin's journey screen reads (remoteworldwidebackend src/types/journey.ts, the source of
// truth): GET /api/admin/analytics/journey and `journey` on one user's page.

export const JOURNEY_RANGES = ["7", "30", "90", "365", "all"] as const;
export type JourneyRange = (typeof JOURNEY_RANGES)[number];

/** Used the browser extension in the last 14 days, not for 14, removed it, or never seen in it. */
export type ExtensionState = "using" | "stopped" | "removed" | "never";
export const EXTENSION_STATE_LABELS: Record<ExtensionState, string> = { using: "Uses it", stopped: "Stopped using it", removed: "Removed it", never: "Never used it" };

/** The backend's src/types/extension.ts. */
export interface ExtensionSummary {
  people: number;
  using: number;
  stopped: number;
  removed: number;
  installs: number;
  removals: number;
  reasons: { label: string; count: number }[];
  funnel: { label: string; people: number }[];
  credits: { byClient: { client: string | null; credits: number; people: number }[]; inExtension: { feature: string; credits: number; people: number }[] };
  actions: { name: string; count: number; people: number }[];
  lastDone: { name: string; people: number }[];
}

export interface UserExtension {
  state: ExtensionState;
  firstAt: string | null;
  lastAt: string | null;
  version: string | null;
  removedAt: string | null;
  removedReason: string | null;
  forms: number;
  sent: number;
  credits: number;
  lastDone: string | null;
}

/** "Did you apply?" (the backend's src/types/applyCheck.ts). */
export interface ApplyCheckSummary {
  asked: number;
  people: number;
  yes: number;
  notYet: number;
  notForMe: number;
  closed: number;
  reasons: { label: string; count: number }[];
}

/** Where a credit was used (the ledger's `client`). */
export const CREDIT_CLIENT_LABELS: Record<string, string> = { extension: "Extension", site: "Website", assistant: "Agent and MCP" };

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
  /** These three are read by the Churn and extension tab; absent from an older backend. */
  extension?: ExtensionSummary;
  applyCheck?: ApplyCheckSummary;
  churn?: { left: number; leftKnown: number; leftDayOne: number; lastUsed: { feature: string; people: number }[] };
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

export type JourneyStepKind = "first-visit" | "prompt" | "signed-up" | "origin" | "first-use" | "extension" | "extension-left" | "checkout" | "paid" | "left";

export interface JourneyStep {
  kind: JourneyStepKind;
  at: string;
  title: string;
  detail: string | null;
}
