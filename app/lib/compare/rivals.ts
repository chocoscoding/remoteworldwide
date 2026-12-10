// The /compare pages: Remote Worldwide against other job-search tools, one entry per rival.
//
// Rival names appear ONLY on /compare and /compare/* (owner, 2026-12-09: the one exception to the
// no-competitor-names rule). Everywhere else, the footer included, the link just says "Compare".
//
// Every fact about a rival comes from that rival's own public pages, read on its `checkedOn` date;
// the URLs read are listed in the comment above each entry. A fact we could not find on their pages
// is a `has: false` cell that says so, never a guess. Be fair: say where they are strong, never
// disparage. Copy rules: no em dashes, no credit amounts, real numbers only.
//
// Remote Worldwide's own prices mirror FALLBACK_CATALOGUE in app/lib/pricing/catalogue.ts (the
// backend's plan seeds); tests/compare-rivals.test.mjs fails if the two drift apart.

export type FeatureKey = "price" | "free" | "ats" | "tailor" | "cover" | "board" | "tracker" | "interview" | "extension" | "human";

/** The table's rows, in order. `matrix`: also a row of the hub's at-a-glance table (ticks only). */
export const FEATURES: { key: FeatureKey; label: string; matrix: boolean }[] = [
  { key: "price", label: "Price", matrix: false },
  { key: "free", label: "Free plan", matrix: true },
  { key: "ats", label: "Match score against a job", matrix: true },
  { key: "tailor", label: "Resume tailored to each job", matrix: true },
  { key: "cover", label: "Cover letters", matrix: true },
  { key: "board", label: "Job listings", matrix: true },
  { key: "tracker", label: "Application tracker", matrix: true },
  { key: "interview", label: "Mock interviews", matrix: true },
  { key: "extension", label: "Browser extension", matrix: true },
  { key: "human", label: "Help from a person", matrix: true },
];

/** `has` draws a tick (true) or a dash (false); without it the cell is plain text. */
export interface Cell {
  has?: boolean;
  text: string;
}
export type Cells = Record<FeatureKey, Cell>;

export interface CompareFaq {
  q: string;
  a: string;
}

export interface Rival {
  slug: string;
  name: string;
  /** Their home page, as people type it. */
  domain: string;
  /** The day their pages were read (YYYY-MM-DD). Shown as "Checked on ...". */
  checkedOn: string;
  /** What it is, in a sentence or two, from their own framing. */
  about: string;
  /** The hub's "pick it if you..." line. */
  bestFor: string;
  /** The hub table's price row: the paid plan billed monthly. */
  monthly: string;
  metaDescription: string;
  cells: Cells;
  /** Where they are strong, from their own pages. */
  strengths: string[];
  pickRival: string[];
  pickUs: string[];
  faq: CompareFaq[];
}

export const RWW_NAME = "Remote Worldwide";

/** Remote Worldwide in a sentence, after each rival's own. */
export const RWW_ABOUT =
  "Remote Worldwide is a board of verified remote jobs open worldwide, with the tools to win them: a tailored resume and cover letter for every job, a match score against the posting, a Chrome extension that fills application forms when you click, a tracker and voice mock interviews.";

export const RWW_BEST_FOR =
  "you want verified remote roles open worldwide and the tools to apply and rehearse, in one place.";

export const RWW_MONTHLY = "$17 to $57";

/** The plan prices, monthly and quarterly, as FALLBACK_CATALOGUE seeds them (in cents). */
export const RWW_PRICES = {
  basic: { month: 1700, quarter: 4500 },
  pro: { month: 3100, quarter: 8000 },
  ultra: { month: 5700, quarter: 15000 },
} as const;

const dollars = (cents: number) => `$${cents / 100}`;
const planPrice = (name: string, plan: { month: number; quarter: number }) =>
  `${name} ${dollars(plan.month)} a month or ${dollars(plan.quarter)} a quarter`;

/** "Basic $17 a month or $45 a quarter, Pro ..., and Ultra ..." */
export const RWW_PRICE_SENTENCE = `${planPrice("Basic", RWW_PRICES.basic)}, ${planPrice("Pro", RWW_PRICES.pro)}, and ${planPrice("Ultra", RWW_PRICES.ultra)}`;

export const RWW_CELLS: Cells = {
  price: { text: `Free, or ${RWW_PRICE_SENTENCE}.` },
  free: {
    has: true,
    text: "Yes, no card needed: the job board, autofill, the tracker, one resume and one cover letter, and a little AI help each month.",
  },
  ats: { has: true, text: "Scores your resume and cover letter against the posting you are applying to." },
  tailor: { has: true, text: "A tailored resume for every job, on Basic and up." },
  cover: { has: true, text: "A tailored cover letter for every job, on Basic and up." },
  board: { has: true, text: "Verified remote roles, open worldwide. Free to search for everyone, no plan needed." },
  tracker: { has: true, text: "On every plan, Free included." },
  interview: {
    has: true,
    text: "Voice mock interviews with your likely interviewer, then a report on your answers and delivery. One a month on Free and Basic, more on Pro and Ultra.",
  },
  extension: { has: true, text: "Chrome: fills application forms from your profile and saved answers, only after you click. Every plan." },
  human: {
    has: true,
    text: "Ultra: we recommend you to partner companies hiring on Remote Worldwide, and a person reviews your CV every month.",
  },
};

export const RIVALS: Rival[] = [
  // Jobscan, read 2026-12-09 and 2026-12-10 (jobscan.co/pricing redirects to app.jobscan.co/plan):
  //   https://www.jobscan.co/
  //   https://app.jobscan.co/plan
  //   https://www.jobscan.co/resume-scanner
  //   https://www.jobscan.co/ai-optimize
  //   https://www.jobscan.co/ai-resume
  //   https://www.jobscan.co/resume-builder
  //   https://www.jobscan.co/cover-letter-generator
  //   https://www.jobscan.co/linkedin-optimization
  //   https://www.jobscan.co/job-search
  //   https://www.jobscan.co/job-tracker
  //   https://www.jobscan.co/auto-apply
  //   https://www.jobscan.co/ai-interview-practice
  //   https://www.jobscan.co/faq
  //   https://www.jobscan.co/about
  //   https://jobscansupport.frontkb.com/en/categories/2362433 (Billing & Subscription: charges in USD)
  //   https://jobscansupport.frontkb.com/en/articles/11538113 (free scans roll over up to 5)
  //   https://jobscansupport.frontkb.com/en/articles/11538561 (a rescan counts as a scan)
  //   https://jobscansupport.frontkb.com/en/articles/11538305 (job search sourced through Indeed's API)
  // Notes: the plan page was read from a Nigerian connection and does not say whether prices vary by
  // region. Their pages give no single user count (the about and plan pages disagree), so none is
  // quoted. Auto Apply is a separate paid feature, so the extension cell does not count it as the
  // extension filling forms.
  {
    slug: "jobscan",
    name: "Jobscan",
    domain: "jobscan.co",
    checkedOn: "2026-12-10",
    about:
      "Jobscan is a resume optimization tool: it scans your resume against a job description for a Match Rate, detects the company's applicant tracking system, and adds a job tracker, a job search and LinkedIn profile optimization.",
    bestFor: "you mainly want to scan your resume against job descriptions and optimize your LinkedIn profile.",
    monthly: "$49.95",
    metaDescription:
      "Remote Worldwide vs Jobscan: prices, free plans, match scoring, tailored resumes, job listings, trackers, interview practice and extensions, side by side from each tool's own pages.",
    cells: {
      price: {
        text: "Free, or Premium at $49.95 a month, or $89.95 every 3 months with a 7-day free trial.",
      },
      free: { has: true, text: "Yes: 5 resume scans a month, the job tracker, the resume builder and the Chrome extension." },
      ats: {
        has: true,
        text: "A Match Rate out of 100 from 30+ checks in a Match Report. It also detects which ATS a company uses.",
      },
      tailor: { has: true, text: "AI Optimize suggests rewrites you accept or reject. Premium rewrites bullets, skills and formatting." },
      cover: { has: true, text: "AI cover letter generator, on Premium or during the 7-day trial." },
      board: {
        has: true,
        text: "AI Job Match ranks jobs sourced from Indeed against your resume, with a remote filter. No remote-only focus stated.",
      },
      tracker: { has: true, text: "Free: stages from saved to offer, interview reminders and a match rate for each saved job." },
      interview: {
        has: true,
        text: "Practice by video or audio, with feedback on pace, filler words and tone. An optional add-on, 20% off on Premium.",
      },
      extension: {
        has: true,
        text: "Chrome: saves jobs from LinkedIn and Indeed to the tracker in one click. Filling forms is a separate paid Auto Apply feature.",
      },
      human: { has: false, text: "Not found for individual job seekers on their pages." },
    },
    strengths: [
      "It detects the applicant tracking system a company uses and tunes its Match Report to it.",
      "A detailed Match Report: a Match Rate out of 100 from 30+ checks across five categories.",
      "LinkedIn profile optimization on Premium, which scores your profile and writes a headline and summary.",
      "Interview practice by video or audio, with feedback on pace, filler words and tone.",
      "A free plan with resume scans every month and a free job tracker.",
    ],
    pickRival: [
      "Mainly want to scan a resume against a job and read a detailed match report",
      "Want your LinkedIn profile scored and rewritten",
      "Want to know which applicant tracking system a company uses",
    ],
    pickUs: [
      "Want only remote roles open worldwide, verified before they go up",
      "Want a tailored resume and cover letter for every job, scored against the posting, from $17 a month",
      "Want mock interviews included in your plan rather than sold as an add-on",
      "Want the extension to fill application forms on every plan, only when you click",
    ],
    faq: [
      {
        q: "Which costs less, Jobscan or Remote Worldwide?",
        a: `Jobscan Premium is $49.95 a month, or $89.95 every 3 months with a 7-day free trial, as Jobscan's plan page showed on 10 December 2026. Remote Worldwide is ${RWW_PRICE_SENTENCE}. Both have a free plan.`,
      },
      {
        q: "Is Jobscan's Match Rate the score an employer's ATS gives me?",
        a: "No, and Jobscan says so: its Match Rate is a visualization tool, not a score assigned by the employer's ATS. Remote Worldwide's match score is also our own measure. It shows how well your resume and cover letter fit the posting, so you can close the gaps before you apply.",
      },
      {
        q: "Does Jobscan include interview practice?",
        a: "Jobscan offers AI interview practice by video or audio as an optional add-on that is not part of a standard subscription, with 20% off for Premium members. Remote Worldwide includes voice mock interviews in its plans: one session a month on Free and Basic, more on Pro and Ultra.",
      },
      {
        q: "Does Jobscan have job listings?",
        a: "Yes. Jobscan's AI Job Match ranks jobs against your resume, with a remote filter, and its help center says the jobs come through Indeed's API. Remote Worldwide lists only remote roles open worldwide, verified before they go up, and searching them is free for everyone.",
      },
    ],
  },


  // Teal, read 2026-12-09 (tealhq.com refused automated fetches, so the pages were read in a browser):
  //   https://www.tealhq.com/
  //   https://www.tealhq.com/pricing
  //   https://www.tealhq.com/tools/job-tracker
  //   https://www.tealhq.com/tools/resume-builder
  //   https://www.tealhq.com/tools/ai-interview-practice
  //   https://www.tealhq.com/tool/resume-job-description-match
  //   https://www.tealhq.com/job-search
  //   https://www.tealhq.com/jobs?workplace_types=remote&query=Software+Engineer
  //   https://help.tealhq.com/en/articles/9530153-teal-vs-teal
  //   https://help.tealhq.com/en/articles/9535168-is-there-a-teal-free-trial
  //   https://help.tealhq.com/en/articles/9592114-frequently-asked-questions-faq
  //   https://help.tealhq.com/en/articles/9457685-downloading-the-teal-job-search-companion-chrome-extension
  //   https://help.tealhq.com/en/articles/9524956-teal-job-search-companion-bookmark-jobs
  //   https://help.tealhq.com/en/articles/11482754-teal-job-search-companion-super-search
  // Notes: a help article also names an annual Teal+ price the pricing page does not show, so only
  // the pricing page's three are used. The help FAQ (2026-11-02) says Interview Practice is no
  // longer available to new users while its feature page still describes it; both are said.
  {
    slug: "teal",
    name: "Teal",
    domain: "tealhq.com",
    checkedOn: "2026-12-09",
    about:
      "Teal is a resume builder and job tracker: it matches your resume to a job's keywords, tracks every job you save, and has a job search and a Chrome extension for saving jobs from other boards.",
    bestFor: "you want a free, unlimited job tracker and keyword matching, and you save jobs from many boards.",
    monthly: "$29",
    metaDescription:
      "Remote Worldwide vs Teal: prices, free plans, match scoring, tailored resumes, job listings, trackers, interview practice and extensions, side by side from each tool's own pages.",
    cells: {
      price: { text: "Free, or Teal+ at $13 every 7 days, $29 every 30 days or $79 every 90 days." },
      free: {
        has: true,
        text: "Yes, no card needed: unlimited resumes and job tracking, 10 templates and a few one-time AI drafts.",
      },
      ats: { has: true, text: "Job Matcher gives a Match Score on a job's keywords: the top 5 on Free, all of them on Teal+." },
      tailor: { has: true, text: "Suggests job-specific rewrites of your summary and bullets. A few on Free, unlimited on Teal+." },
      cover: { has: true, text: "AI cover letter generator: 2 on Free, unlimited on Teal+." },
      board: {
        has: true,
        text: "A job search with millions of openings, a Remote filter and saved-search alerts. Remote is one category among several.",
      },
      tracker: { has: true, text: "A core feature: unlimited job tracking on Free, with stages, contacts, notes and email templates." },
      interview: {
        has: false,
        text: "Their help center says Interview Practice is no longer available to new users, though a feature page still describes it.",
      },
      extension: {
        has: true,
        text: "Chrome: saves jobs from 40+ job boards and searches several at once. Filling application forms not found on their pages.",
      },
      human: { has: false, text: "Not found on their pages." },
    },
    strengths: [
      "A generous free plan: unlimited resumes and unlimited job tracking, with no card needed.",
      "A deep job tracker that works like a CRM for your search, with stages, contacts, notes and 40+ email templates.",
      "One-click saving from more than 40 job boards with its Chrome extension, plus a search across several boards at once.",
      "A live keyword Match Score, 100+ resume templates and 2,000+ resume examples.",
      "Short billing periods, down to 7 days, if your search will be quick.",
    ],
    pickRival: [
      "Want an unlimited job tracker for free",
      "Save jobs from many different job boards and want them all in one place",
      "Want to pay by the week for a short, intense search",
    ],
    pickUs: [
      "Want only remote roles that are open worldwide, verified before they go up",
      "Want the extension to fill in the application form, not only save the job",
      "Want to rehearse out loud in a voice mock interview with your likely interviewer",
      "Want introductions to partner companies hiring on Remote Worldwide (Ultra)",
    ],
    faq: [
      {
        q: "Which costs less, Teal or Remote Worldwide?",
        a: `Teal+ is $13 every 7 days, $29 every 30 days or $79 every 90 days, as Teal's pricing page showed on 9 December 2026. Remote Worldwide is ${RWW_PRICE_SENTENCE}. Both have a free plan with no card needed.`,
      },
      {
        q: "Does Teal have a job board?",
        a: "Yes. Teal's job search lists millions of openings, with a Remote filter and saved-search alerts. Remote Worldwide lists only remote roles open worldwide, verified before they go up, and searching them is free for everyone.",
      },
      {
        q: "Does Teal fill in job applications?",
        a: "Teal's Chrome extension saves jobs from more than 40 job boards and can search several at once. We did not find application form filling on Teal's pages. Remote Worldwide's Chrome extension fills a form from your profile and saved answers, on every plan, and only after you click.",
      },
      {
        q: "Does Teal offer interview practice?",
        a: "Teal's help center says Interview Practice is no longer available to new users, though a feature page still describes it. Remote Worldwide runs voice mock interviews with the kind of interviewer you are likely to meet, then reports on your answers and your delivery.",
      },
    ],
  },

  // Huntr, read 2026-12-09:
  //   https://huntr.co/
  //   https://huntr.co/pricing
  //   https://huntr.co/product/resume-checker
  //   https://huntr.co/product/resume-tailor
  //   https://huntr.co/product/job-tracker
  //   https://huntr.co/product/job-application-autofill
  //   https://huntr.co/product/interview-question-generator
  //   https://huntr.co/product/ai-cover-letter-generator
  //   https://huntr.co/product/interview-tracker
  //   https://huntr.co/product/job-clipper
  //   https://help.huntr.co/
  // Notes: the job tracker page says Pro "costs $30/month", which is the quarterly plan's monthly
  // rate; the pricing page's prices are the ones used. huntr.co/jobs is the app's own screen, not a
  // public board, so no job board is claimed for them.
  {
    slug: "huntr",
    name: "Huntr",
    domain: "huntr.co",
    checkedOn: "2026-12-09",
    about:
      "Huntr is a job application tracker with AI resume tools: it organizes your search on a board, tailors resumes and cover letters, and its Chrome extension saves jobs and autofills applications.",
    bestFor: "you mainly want a detailed tracker and free autofill for jobs you find on other sites.",
    monthly: "$40",
    metaDescription:
      "Remote Worldwide vs Huntr: prices, free plans, match scoring, tailored resumes, job listings, trackers, interview practice and extensions, side by side from each tool's own pages.",
    cells: {
      price: { text: "Free, or Pro at $40 a month, $90 every 3 months or $160 every 6 months." },
      free: {
        has: true,
        text: "Yes: track up to 100 jobs, unlimited base resumes, 2 tailored resumes and unlimited autofills.",
      },
      ats: { has: true, text: "A Job Match Score and a base ATS score. Basic on Free, advanced on Pro." },
      tailor: { has: true, text: "Rewrites your bullet points for a job and scores the match as you go. 2 tailored resumes on Free." },
      cover: { has: true, text: "Cover letters tailored to each job. A few on Free, unlimited on Pro." },
      board: { has: false, text: "No job board found on their pages. Huntr saves jobs you find anywhere else." },
      tracker: { has: true, text: "Its core: a drag-and-drop board with contacts, documents per job, a map view and metrics." },
      interview: {
        has: false,
        text: "No mock interviews found. An Interview Question Generator suggests questions with sample STAR answers.",
      },
      extension: { has: true, text: "Chrome: saves jobs from any site and autofills applications on thousands of sites. Unlimited on Free." },
      human: { has: false, text: "Not found for job seekers on their pages." },
    },
    strengths: [
      "A mature job tracker: a drag-and-drop board with contacts, documents for each job, a map view and search metrics.",
      "A generous free plan: up to 100 tracked jobs, unlimited base resumes and unlimited application autofills.",
      "A Chrome clipper that saves a job from any site, so every lead lands in one place wherever you found it.",
      "A wide set of AI resume tools: a checker with a Job Match Score, a tailor, and summary, bullet and skills writers.",
    ],
    pickRival: [
      "Want a detailed job-search CRM with contacts, a map view and metrics",
      "Find most of your jobs on other sites and want to clip them in one place",
      "Want unlimited autofill and up to 100 tracked jobs without paying",
    ],
    pickUs: [
      "Want remote roles open worldwide, verified before they go up, in the same place you apply",
      "Want a tailored resume and cover letter for every job, scored against the posting",
      "Want to rehearse out loud in a voice mock interview before the real one",
      "Want paid plans from $17 a month",
    ],
    faq: [
      {
        q: "Which costs less, Huntr or Remote Worldwide?",
        a: `Huntr Pro is $40 a month, $90 every 3 months or $160 every 6 months, as Huntr's pricing page showed on 9 December 2026. Remote Worldwide is ${RWW_PRICE_SENTENCE}. Both have a free plan.`,
      },
      {
        q: "Does Huntr have a job board?",
        a: "We did not find one on Huntr's pages. Huntr saves jobs you find anywhere with its Chrome clipper. Remote Worldwide lists verified remote roles open worldwide, and searching them is free for everyone.",
      },
      {
        q: "Do both fill in job applications?",
        a: "Yes. Huntr's Chrome extension autofills applications, and its free plan includes unlimited autofills. Remote Worldwide's Chrome extension fills a form from your profile and saved answers, on every plan, and only after you click.",
      },
      {
        q: "Does Huntr offer mock interviews?",
        a: "We did not find mock interviews on Huntr's pages. Its Interview Question Generator suggests likely questions with sample answers based on your resume. Remote Worldwide runs voice mock interviews with the kind of interviewer you are likely to meet, then reports on your answers and your delivery.",
      },
    ],
  },

  // Rezi, read 2026-12-09:
  //   https://www.rezi.ai/
  //   https://www.rezi.ai/pricing
  //   https://www.rezi.ai/tools
  //   https://www.rezi.ai/tools/job-search
  //   https://www.rezi.ai/tools/ai-interview-practice
  //   https://www.rezi.ai/rezi-chrome-extension
  //   https://www.rezi.ai/tools/resume-checker
  //   https://www.rezi.ai/tools/resume-keyword-scanner
  //   https://www.rezi.ai/tools/ai-resume-agent
  //   https://www.rezi.ai/tools/cover-letter-generator
  //   https://www.rezi.ai/tools/resignation-letter-generator
  //   https://www.rezi.ai/ai-apply-app
  // Notes: the pricing page's Lifetime card and its FAQ disagree on which AI tools Lifetime keeps,
  // so the page only gives Lifetime's price. Rezi says its job search "is not a job board".
  {
    slug: "rezi",
    name: "Rezi",
    domain: "rezi.ai",
    checkedOn: "2026-12-09",
    about:
      "Rezi is an AI resume builder: you build, check and tailor a resume, with a 27-point Rezi Score, a job search, a tracker, video interview practice and an autofill extension.",
    bestFor: "you want detailed resume scoring, video interview practice or a one-time Lifetime price.",
    monthly: "$29",
    metaDescription:
      "Remote Worldwide vs Rezi: prices, free plans, resume scoring, tailored resumes, job listings, trackers, interview practice and extensions, side by side from each tool's own pages.",
    cells: {
      price: { text: "Free, or Pro at $29 a month or $57 every 3 months. Lifetime is $149, paid once." },
      free: {
        has: true,
        text: "Yes, no card needed: 1 resume, 1 AI interview, a limited AI Resume Agent and 3 PDF downloads.",
      },
      ats: {
        has: true,
        text: "Rezi Score rates a resume on 27 checks. A separate Keyword Scanner compares it with a job description.",
      },
      tailor: { has: true, text: "The AI Resume Agent suggests changes to match a job description you add." },
      cover: { has: true, text: "A cover letter generator that works from your Rezi resume, the company and the job title." },
      board: {
        has: true,
        text: "A job search of 3M+ jobs from company websites, updated hourly. No remote-only focus stated.",
      },
      tracker: { has: true, text: "Sorts applications into saved, applied, interviewing and rejected." },
      interview: {
        has: true,
        text: "Video mock interviews with a score, a transcript, and feedback on tone, pace and filler words. 1 on Free.",
      },
      extension: {
        has: true,
        text: "Chrome: autofills applications on major systems such as Workday, Greenhouse and Lever. Autofill is free.",
      },
      human: { has: true, text: "Pro includes a monthly expert review." },
    },
    strengths: [
      "Rezi Score checks a resume on 27 points across content, format, optimization and best practices.",
      "Free autofill in its Chrome extension, across major application systems such as Workday, Greenhouse and Lever.",
      "Video mock interviews with a score, a transcript and feedback on tone, pace and filler words.",
      "A Lifetime plan paid once, a 30-day refund on paid plans, and apps for iOS and Android.",
    ],
    pickRival: [
      "Want a detailed resume check: Rezi Score runs 27 checks",
      "Want to practise interviews on video, with feedback on tone and pace",
      "Prefer to pay once: Lifetime is $149",
      "Want a large job search across company sites, remote or not",
    ],
    pickUs: [
      "Want only remote roles that are open worldwide, verified before they go up",
      "Want a tailored resume and cover letter for every job, scored against the posting itself",
      "Want a voice mock interview with the kind of interviewer you are likely to meet",
      "Want introductions to partner companies hiring on Remote Worldwide (Ultra)",
    ],
    faq: [
      {
        q: "Which costs less, Rezi or Remote Worldwide?",
        a: `Rezi Pro is $29 a month or $57 every 3 months, and Rezi Lifetime is $149 paid once, as Rezi's pricing page showed on 9 December 2026. Remote Worldwide is ${RWW_PRICE_SENTENCE}. Both have a free plan with no card needed.`,
      },
      {
        q: "How do the resume scores differ?",
        a: "Rezi Score rates a resume on its own, out of 100, across 27 checks, and a separate Keyword Scanner lists the keywords a job description asks for. Remote Worldwide scores your resume and cover letter against the specific posting you are applying to.",
      },
      {
        q: "Do both offer mock interviews?",
        a: "Yes. Rezi's AI mock interviewer runs on video and reports on tone, pace and filler words, and its free plan includes one. Remote Worldwide runs voice mock interviews with the kind of interviewer you are likely to meet, then reports on your answers and your delivery. Free and Basic include one session a month; Pro and Ultra support more practice.",
      },
      {
        q: "Does Rezi have a remote job board?",
        a: "Rezi has a job search of over 3 million jobs from company websites, and says it is not a job board. We found no remote-only focus on its pages. Remote Worldwide lists only remote roles open worldwide, verified before they go up.",
      },
    ],
  },
];

export const comparePath = (rival: Pick<Rival, "slug">) => `/compare/${rival.slug}`;

export const rivalBySlug = (slug: string) => RIVALS.find((rival) => rival.slug === slug);

/** "2026-12-09" as "9 December 2026", the same on the server and in every browser. */
export const checkedLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** The latest check across every rival, for the hub. */
export const lastChecked = () => RIVALS.map((rival) => rival.checkedOn).sort().at(-1) ?? "";

/** A rival page's questions: its own, then the two every page answers. */
export const compareFaq = (rival: Rival): CompareFaq[] => [
  ...rival.faq,
  {
    q: `Can I use ${rival.name} and Remote Worldwide together?`,
    a: `Yes. Nothing stops you running both. Some people keep a tool they already like and use Remote Worldwide for remote job listings, tailored documents and interview practice.`,
  },
  {
    q: "How did you check these facts?",
    a: `We read ${rival.name}'s own public pages on ${checkedLabel(rival.checkedOn)}: the home page, pricing, feature pages and help articles. Plans change, so check ${rival.domain} before you buy. If something here is out of date, email contact@remoteworldwide.net and we will fix it.`,
  },
];

/** The hub's questions. */
export const HUB_FAQ: CompareFaq[] = [
  {
    q: "Why does Remote Worldwide publish comparisons?",
    a: "People ask how we differ from tools they already know. These pages answer with facts from each tool's own pages, including where they are stronger than us.",
  },
  {
    q: "How were these facts checked?",
    a: "We read each tool's own public pages: the home page, pricing, feature pages and help articles. Each comparison shows the date it was checked. Prices and plans change, so confirm on their site before you buy.",
  },
  {
    q: "Is Remote Worldwide free?",
    a: `Yes. The Free plan needs no card and includes the job board, autofill from your profile and saved answers, the application tracker, one resume and one cover letter, and a little AI help each month. Paid plans are ${RWW_PRICE_SENTENCE}.`,
  },
  {
    q: "Something here is out of date. How do I tell you?",
    a: "Email contact@remoteworldwide.net with the page and what changed. We will check it against their own pages and correct it.",
  },
];
