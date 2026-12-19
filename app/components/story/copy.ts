import type { JourneyStep } from "@/app/components/waitlist/Journey";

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
export const METHOD_SUB = "See how one job posting guides your resume, application and interview practice.";

/** Ultra's referral, said once under the method. */
export const REFERRAL_LINE = "On Ultra, we also recommend you directly to partner companies hiring on RemoteWorldwide.";
