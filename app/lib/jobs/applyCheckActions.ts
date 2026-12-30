// What "Did you apply?" asks the server and writes to it (applyCheck.ts has the when). Loaded only
// once there is a question to ask, so no other page carries it.

import { createApplication, findDuplicateApplication, isTrackedSamePosting, sentOn, updateApplication, wasApplied } from "@/app/lib/applications/api";
import { saveJob } from "./api";
import type { ApplyCheckEntry } from "./applyCheck";

const query = (entry: ApplyCheckEntry) => ({ company: entry.company, role: entry.title, url: entry.url });

/** In the tracker already: the extension logged it, or the person did. Then there is nothing to ask. */
export async function alreadyTracked(entry: ApplyCheckEntry, now = Date.now()): Promise<boolean> {
  const prior = await findDuplicateApplication(query(entry));
  if (!prior) return false;
  // A minute's slack: the server's clock stamped one of the two times.
  return isTrackedSamePosting(prior, now) || (wasApplied(prior) && Date.parse(sentOn(prior)) >= entry.at - 60_000);
}

/** "Yes": the job's card becomes an application, or gets made as one. Safe to press again after a failure. */
export async function trackApplied(entry: ApplyCheckEntry): Promise<void> {
  const prior = await findDuplicateApplication(query(entry));
  if (prior && isTrackedSamePosting(prior, Date.now())) return;
  if (prior?.status === "saved") {
    await updateApplication(prior.id, { status: "applied" });
    return;
  }
  // For the logo and the description on the card; a job taken down since is still an application.
  const saved = await saveJob({ platformJobId: entry.jobId }).catch(() => null);
  await createApplication({
    company: entry.company,
    role: entry.title,
    url: entry.url,
    savedJobId: saved?.id ?? null,
    status: "applied",
    source: "internal",
    idempotencyKey: `apply-check:${entry.jobId}:${entry.at}`,
  });
}
