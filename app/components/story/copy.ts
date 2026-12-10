// The sales story's words (sales plan, 2026-12-09), shared by /land-this-role and the home page.
// Every claim here is real: the under-70 figure is from RemoteWorldwide's own first resume scores.

import type { StoryLine } from "@/app/components/waitlist/ProblemStory";
import type { JourneyStep } from "@/app/components/waitlist/Journey";

/** Act one, inked in as it scrolls on /land-this-role and printed on the home page. */
export const PROBLEM_LINES: StoryLine[] = [
  { text: "A good remote role gets *hundreds* of applications." },
  { text: "Screening software *ranks* most resumes low before a person reads them." },
  { text: "More than half the people who score their resume on RemoteWorldwide get under 70 out of 100 the first time.", mark: true },
];

/** The line under the problem, before the way out. */
export const PROBLEM_AFTER = "Sending more applications doesn't fix that. Sending better ones does.";

/** Act two: the method, three steps. */
export const METHOD_STEPS: JourneyStep[] = [
  {
    key: "match",
    visual: "score",
    short: "Match",
    title: "Score your resume against the job",
    body: "See your match out of 100 and exactly what's missing, before screening software does.",
  },
  {
    key: "apply",
    visual: "tailor",
    short: "Apply",
    title: "A resume and cover letter written for this job",
    body: "Both rewritten around the posting from your real experience. Then the Chrome extension fills the application form after you click.",
  },
  {
    key: "rehearse",
    visual: "rehearse",
    short: "Rehearse",
    title: "Rehearse with the interviewer you'll likely meet",
    body: "A voice mock interview built on the posting, with a report on your answers and your delivery.",
  },
];

export const METHOD_HEADING = "Match. Apply. Rehearse.";
export const METHOD_SUB = "Three steps that turn an application into an interview.";

/** Ultra's referral, said once under the method. */
export const REFERRAL_LINE = "On Ultra, we also recommend you directly to partner companies hiring on RemoteWorldwide.";
