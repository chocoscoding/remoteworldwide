import { confirmedCountry } from "./countryPreference";

// Apply counts use the country explicitly chosen in "I live in", never the
// job's eligible regions. No permission prompts on listing views or clicks.
export function countJobEvent(id: string, kind: "impression" | "apply-click") {
  const url = `/api/jobs/${encodeURIComponent(id)}/${kind}`;
  try {
    const country = kind === "apply-click" ? confirmedCountry() : "";
    const body = /^[A-Z]{2}$/.test(country) ? new Blob([JSON.stringify({ country })], { type: "application/json" }) : undefined;
    if (navigator.sendBeacon?.(url, body)) return;
    void fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {
    // Counting must never stop a job from opening.
  }
}
