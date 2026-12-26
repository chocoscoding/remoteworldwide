// The public AI tool pages (/tools and /tools/[slug]): one entry per tool, in the order the
// search runs. Every claim here was checked against the app on 2026-10-05 (plans and gates:
// remoteworldwideai planService; credits: CREDIT_COSTS in app/lib/pricing/catalogue.ts; the
// extension's sites: rwwextension's adapters). Change a feature, change its line here.
//
// House rules for the words: no em dashes, no rival product names, no invented numbers or users,
// and no per-action credit prices (owner, 2026-11-10): say which plan has a tool, not what it spends.
// Slugs are the searches each page answers, so keep them once Google has them.

import { EXTENSION_URL } from "@/app/lib/extension/url";

import { discoveryTools, type DiscoveryKey } from "./discovery";

export type ToolKey = DiscoveryKey | "resume" | "ats" | "cover" | "autofill" | "extension" | "interview" | "tracker";

export type Tool = {
  key: ToolKey;
  slug: string;
  /** The page's H2-sized name, and the link text everywhere else. */
  name: string;
  card: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  h1: { before: string; mark: string; after?: string };
  intro: string;
  action: string;
  /** Where a signed-in visitor goes. */
  dashboardHref: string;
  openLabel: string;
  steps: { title: string; body: string }[];
  featuresHeading: string;
  features: { title: string; body: string }[];
  cost: { heading: string; body: string };
  /** The schema.org Offer's note: what is free and what is not. */
  priceNote: string;
  faq: { q: string; a: string }[];
  related: ToolKey[];
};

export const TOOLS: Tool[] = [
  {
    key: "resume",
    slug: "ai-resume-builder",
    name: "AI resume builder",
    card: "Tailor your experience to the job description.",
    metaTitle: "AI Resume Builder: Tailor Your Resume to Every Job | Remote Worldwide",
    metaDescription:
      "Build your resume in six ATS-friendly templates, then tailor it to each posting with AI: missing keywords, sharper bullets, one page. Export to PDF or Word.",
    keywords: ["ai resume builder", "tailor resume to job description", "ats friendly resume", "resume builder", "remote job resume"],
    h1: { before: "AI resume builder", mark: "for your next job" },
    intro: "Start with your resume or build one from scratch. Review suggested edits against the job posting before you export.",
    action: "Build my resume",
    dashboardHref: "/dashboard/resume",
    openLabel: "Open the resume builder",
    steps: [
      { title: "Start your way", body: "From scratch, from a PDF or Word file you upload, or built with AI from your profile and a target seniority." },
      { title: "Aim it at a job", body: "Pick a saved posting. AI tailors the resume to it and lists the keywords it can't find, so you tick in the ones that are true." },
      { title: "Polish and export", body: "Rewrite a section three ways, quantify your bullets, trim to one page, then download it as a PDF or a Word file." },
    ],
    featuresHeading: "Resume editing and export",
    features: [
      { title: "Six templates, one click apart", body: "Atlas, Beacon, Cadence, Linen, Meridian and Quarry. Switch any time; your content stays put and the switch is one undo away." },
      { title: "Tailor to a job", body: "Point it at a saved posting and AI reshapes your experience around what that role asks for, using what you actually did." },
      { title: "Add missing keywords", body: "See the terms the posting uses that your resume doesn't, and add the ones that are true to your skills, one by one or all at once." },
      { title: "Polish the writing", body: "Rewrite a section with three phrasings to choose from, quantify your bullets, shorten to one page, or fix tone and grammar." },
      { title: "Readable by an ATS", body: "PDF exports keep selectable text, and the Word file is always one column, the layout applicant tracking systems parse best." },
      { title: "Make it yours", body: "Colours, fonts, header, headings, spacing, photo, links and section order, plus your own custom sections. Every page is A4." },
    ],
    cost: {
      heading: "Create one resume for free.",
      body: "Free includes all templates and exports with limited AI help. Basic adds more AI help and unlimited resumes.",
    },
    priceNote: "Free includes one resume and limited AI help. Basic adds unlimited resumes.",
    faq: [
      { q: "Is the resume builder free?", a: "Yes. Free includes one resume with every template and export (PDF, Word and Markdown). Basic adds more AI help and unlimited resumes." },
      { q: "Will AI make things up on my resume?", a: "No. It writes from your own resume or profile, and won't invent a career if you've given it nothing to work from. You see every suggestion before it's applied." },
      { q: "Is the resume ATS-friendly?", a: "PDF exports keep real, selectable text, and the Word export is always a single column, which applicant tracking systems read most reliably. You can check any version with the ATS resume checker." },
      { q: "Can I import my existing resume?", a: "Yes. Upload a PDF, Word or text file and it's turned into an editable resume you can restyle and tailor." },
      { q: "What page size are resumes?", a: "Every resume is A4." },
    ],
    related: ["ats", "github", "cover"],
  },
  {
    key: "ats",
    slug: "ats-resume-checker",
    name: "ATS resume checker",
    card: "See which job requirements your resume covers.",
    metaTitle: "ATS Resume Checker: Free Resume Score Against Any Job | Remote Worldwide",
    metaDescription:
      "Check your resume for free against a job description or try a general review. See your score and up to three gaps. Guests get one free check per IP address.",
    keywords: ["ats resume checker", "resume score", "ats score", "resume keyword checker", "check resume against job description"],
    h1: { before: "ATS resume checker", mark: "for your next job" },
    intro: "Check one job for free as a guest. See your match score and which requirements need stronger evidence. Signed-in checks cost one credit per job.",
    action: "Open the full checker",
    dashboardHref: "/dashboard/ats",
    openLabel: "Open the ATS checker",
    steps: [
      { title: "Add your resume", body: "Paste your resume or upload a PDF, DOCX or text file." },
      { title: "Add the job", body: "Choose a listing, paste a public job link or add the job description. You can also run a general check." },
      { title: "Close the gaps", body: "Review your match score and up to three gaps. Open the full checker for suggested edits." },
    ],
    featuresHeading: "How to read your score",
    features: [
      { title: "A 0 to 100 match score", body: "A score of 85 or higher indicates a strong match. Below 65, start by reviewing the missing requirements." },
      { title: "Four things that move it", body: "Keyword match, parseability, impact language, and length and format, each scored on its own." },
      { title: "Every gap, explained", body: "Requirements marked Not found or Partly covered, flagged where the posting says they're required, beside the closest line in your resume." },
      { title: "Keyword by keyword", body: "Which of the posting's keywords you cover and which you're missing, at a glance." },
      { title: "Suggested rewrites", body: "Your bullets, sharpened: a before and after for the lines that would lift your score most." },
      { title: "A report to keep", body: "Download it as a PDF, Word or Markdown file, and add any gap to your plan as a task." },
    ],
    cost: {
      heading: "On every plan, including Free.",
      body: "Try a preview without an account. Free includes three fit checks a month. Detailed recommendations start on Basic.",
    },
    priceNote: "Basic scores on every plan. Detailed recommendations on Basic and above.",
    faq: [
      { q: "Is the ATS resume checker free?", a: "Guests get one free check per IP address. Sign in to run more checks. Each job or repeat check uses one credit." },
      { q: "What is an ATS?", a: "An applicant tracking system: the software employers use to collect applications and, often, to filter and rank them by how well a resume matches the posting." },
      { q: "Do I need a job posting to get a score?", a: "Choose General check to review your resume without a job posting. Add a posting when you want to see how closely your experience matches a specific role." },
      { q: "Can I check against a job from another site?", a: "Yes. Paste a public job link or the full job description. If the site blocks access, paste the text instead." },
      { q: "What file types can I upload?", a: "PDF, Word (.docx) and plain text, or any resume you've made in the resume builder." },
      { q: "Does ticking a gap change my score?", a: "It shows a projected lift, clearly labelled as a projection. To get a new score, update your resume and scan it again." },
    ],
    related: ["compare", "resume", "tracker"],
  },
  {
    key: "cover",
    slug: "ai-cover-letter-generator",
    name: "AI cover letter generator",
    card: "Turn relevant experience into a first draft.",
    metaTitle: "AI Cover Letter Generator from Your Resume | Remote Worldwide",
    metaDescription:
      "Write a cover letter from the job posting and your real resume, in four tones from warm to formal. Edit it, revise it to your own note, and download a PDF or Word file.",
    keywords: ["ai cover letter generator", "cover letter generator", "cover letter from resume", "write a cover letter", "remote job cover letter"],
    h1: { before: "AI cover letters", mark: "in your own voice" },
    intro: "Choose a job and a tone. Edit a draft based on your resume, then download it as a PDF or Word file.",
    action: "Draft my letter",
    dashboardHref: "/dashboard/cover",
    openLabel: "Open cover letters",
    steps: [
      { title: "Pick the job and your resume", body: "A listing from the board, a link, or the posting pasted in, plus the resume you're sending." },
      { title: "Choose a tone", body: "Warm and direct, Formal, Story-led or Short. Each one is written to its own length, from two paragraphs to four." },
      { title: "Make it yours", body: "Edit it in place, ask for a revision to your own note, then copy it, print it or download it." },
    ],
    featuresHeading: "Writing and revising your letter",
    features: [
      { title: "Grounded in your resume", body: "It writes from your real experience and the posting's actual asks, so the letter connects the two instead of repeating your resume." },
      { title: "Four tones", body: "Warm and direct, Formal, Story-led or Short. Every tone you've written stays one click away." },
      { title: "Revise to your own note", body: "Tell it what to change in plain words, like \"lead with the design system\" or \"less formal\", and get a reworked draft." },
      { title: "A real editor", body: "Rich text with theme, font, spacing and letterhead controls, so it looks as considered as it reads." },
      { title: "Ready to send", body: "Copy it, print it, or download it as a PDF or Word file. In the browser extension, you can write one and insert it straight into the form." },
    ],
    cost: {
      heading: "One letter free. Unlimited from Basic.",
      body: "Free keeps one cover letter you can edit, revise and download. Basic and up keep as many letters as you write.",
    },
    priceNote: "Free plan keeps one cover letter; Basic and up keep as many as you write.",
    faq: [
      { q: "Is the cover letter generator free?", a: "Free keeps one cover letter, and editing, revising and downloading it stay open. Basic and up keep as many letters as you like." },
      { q: "Does it make up experience?", a: "No. It writes from the resume you choose and the posting, and you approve and edit every word before you send it." },
      { q: "Can I write my own instead?", a: "Yes. \"Write your own\" opens a blank letter in the same editor, with the same themes and downloads." },
      { q: "How long is each letter?", a: "Short is two paragraphs, Warm and direct is three, and Formal and Story-led are four." },
      { q: "What formats can I download?", a: "PDF and Word (.docx). You can also copy it or print it." },
    ],
    related: ["resume", "apply", "ats"],
  },
  {
    key: "autofill",
    slug: "job-application-autofill",
    name: "Job application autofill",
    card: "Fill forms from your profile and saved answers.",
    metaTitle: "Job Application Autofill Extension for Chrome | Remote Worldwide",
    metaDescription:
      "Fill job applications on Greenhouse, Lever and Ashby from your profile and saved answers, on your click. Draft open answers with AI and track every application.",
    keywords: ["job application autofill", "autofill job applications", "job application chrome extension", "greenhouse autofill", "lever autofill"],
    h1: { before: "Job application autofill", mark: "you control" },
    intro: "Fill a supported form with your profile and saved answers. You review the details and submit it yourself.",
    action: "View in Chrome Web Store",
    dashboardHref: EXTENSION_URL,
    openLabel: "Add it to Chrome",
    steps: [
      { title: "Open an application", body: "On Greenhouse, Lever or Ashby the extension recognises the form. Add any other careers site from the panel with one permission." },
      { title: "Press autofill", body: "It fills from your resume and saved answers, or continues a draft you started. Open questions can be drafted with AI." },
      { title: "Review and submit", body: "You check every field and press submit yourself. It tracks the application, with ten seconds to undo." },
    ],
    featuresHeading: "What the extension fills in",
    features: [
      { title: "Consent first", body: "Nothing is typed until you press a button. Filling as the form loads is a setting, off unless you turn it on." },
      { title: "Your saved answers", body: "Save an answer once to your profile and reuse it on the next form." },
      { title: "AI for open questions", body: "\"Answer with AI\" drafts a reply from your resume and the posting, and can write up to eight at once." },
      { title: "Drafts that remember", body: "Close the tab halfway through and your answers are kept as a draft, with a small badge on the page when one is waiting." },
      { title: "Score and tailor in the panel", body: "Score your match for the job on screen, ask questions about it, write a cover letter and pick which resume to upload." },
      { title: "Safe by design", body: "It never fills identity, bank or card numbers, passwords or dates of birth, and demographic questions only from answers you saved yourself." },
    ],
    cost: {
      heading: "Autofill on every plan, including Free.",
      body: "Filling from your profile and saved answers, saving answers and keeping drafts come with every plan. AI answers start on Basic. Matching and drafting use credits.",
    },
    priceNote: "Free to install, with autofill on every plan; AI answers start on Basic. Matching and drafting use credits.",
    faq: [
      { q: "Which sites does it work on?", a: "It recognises application forms on Greenhouse, Lever and Ashby out of the box. You can add any other careers site from the panel, with one Chrome permission for that site." },
      { q: "Does it submit applications for me?", a: "Never. It fills fields when you press the button, and you review and submit the form yourself." },
      { q: "Is the extension free?", a: "It's free to install. Autofill from your profile and saved answers, and drafts, come with every plan, including Free. AI answers start on Basic. Matching and drafting use credits." },
      { q: "Do I need a separate account?", a: "No. It uses your Remote Worldwide sign-in." },
      { q: "What will it never fill?", a: "Identity, bank or card numbers, passwords and dates of birth. Demographic questions are only filled from answers you saved yourself, with that setting turned on." },
      { q: "Which browsers are supported?", a: "Chrome, from the Chrome Web Store." },
    ],
    related: ["extension", "cover", "tracker"],
  },
  {
    key: "extension",
    slug: "chrome-extension",
    name: "Chrome extension",
    card: "Save unfinished applications and pick up where you left off.",
    metaTitle: "Chrome Extension: Save and Resume Job Applications | Remote Worldwide",
    metaDescription:
      "Never lose a half-finished job application again. The Remote Worldwide Chrome extension saves your answers as you type and picks up where you stopped, on your click.",
    keywords: ["job application chrome extension", "save job application progress", "resume job application later", "job search extension", "remote worldwide extension"],
    h1: { before: "Save applications", mark: "in Chrome" },
    intro: "Come back to an unfinished application, even after closing the tab. Restore your answers with one click.",
    action: "View in Chrome Web Store",
    dashboardHref: EXTENSION_URL,
    openLabel: "Add it to Chrome",
    steps: [
      {
        title: "Fill in a form as usual",
        body: "On Greenhouse, Lever, Ashby or any careers site you've added, everything you answer is saved as you type: first in your browser, then to your account.",
      },
      {
        title: "Leave whenever you need to",
        body: "Refresh, close the tab, come back days later. Unsent applications are listed under Application drafts on the website.",
      },
      {
        title: "Press Continue my draft",
        body: "Open the posting again and its button shows a \"!\". Press \"Continue my draft\" and the answers you had go back in, ready to finish.",
      },
    ],
    featuresHeading: "What the extension saves",
    features: [
      {
        title: "Saved as you type",
        body: "Each answer is kept in your browser the moment you type it, so a refresh never loses it, and synced to your account shortly after.",
      },
      {
        title: "A nudge on the right page",
        body: "When a posting has a saved draft, the extension's button on the page shows an amber \"!\". Hover it for \"Continue my draft\", with how many answers it holds.",
      },
      {
        title: "Your say, every time",
        body: "Nothing goes back into the form until you press the button, and you can choose your draft or a fresh fill from your resume instead.",
      },
      {
        title: "One draft per job",
        body: "Tracking links and the different addresses a posting lives at all lead to the same draft, so you never end up with three half-finished copies.",
      },
      {
        title: "Every draft in one list",
        body: "Application drafts on the website lists everything you started and didn't send, with Continue and Mark as applied. Once applied, a draft stays for 30 days.",
      },
      {
        title: "Your answers, kept",
        body: "Apply by any route (the extension, the apply wizard or the tracker) and the draft's answers join that application's record, so you can reuse them next time.",
      },
      {
        title: "The rest of the panel",
        body: "Autofill from your resume and saved answers, score your match, ask about the job, write a cover letter and track the application, with ten seconds to undo.",
      },
    ],
    cost: {
      heading: "Free to install. Drafts on every plan.",
      body: "Saving and continuing drafts, autofill from your profile and saved answers, and tracking come with every plan, including Free. AI answers start on Basic and use credits.",
    },
    priceNote: "Drafts and profile autofill are free. AI answers start on Basic.",
    faq: [
      {
        q: "What happens if I close the tab halfway through an application?",
        a: "Your answers are already saved. Open the same posting again and the extension's button shows a \"!\": press \"Continue my draft\" and they go back into the form.",
      },
      {
        q: "Where are my drafts saved?",
        a: "In your browser first, the moment you type, and then on your Remote Worldwide account, where they're listed under Application drafts on the website.",
      },
      {
        q: "Will it fill the form on its own?",
        a: "No. Nothing is typed into a page until you press a button. Filling as a form loads is a setting, off unless you turn it on.",
      },
      { q: "Do I need a paid plan for drafts?", a: "No. Saving and continuing drafts works on every plan, including Free." },
      {
        q: "What happens to a draft after I apply?",
        a: "Its answers join that application's record and it moves to the Applied tab of Application drafts, where it stays for 30 days.",
      },
      {
        q: "Which sites does it work on?",
        a: "Greenhouse, Lever and Ashby out of the box. Add any other careers site from the panel with one Chrome permission for that site.",
      },
      { q: "Do I need a separate account?", a: "No. The extension uses your Remote Worldwide sign-in." },
    ],
    related: ["autofill", "tracker", "cover"],
  },
  {
    key: "interview",
    slug: "ai-mock-interview",
    name: "AI mock interview",
    card: "Practise out loud and get feedback on your answers.",
    metaTitle: "AI Mock Interview: Voice Interview Practice with Feedback | Remote Worldwide",
    metaDescription:
      "Practise interviews out loud with an AI voice interviewer. Questions come from the posting and your resume, then a report scores your answers, pace and filler words.",
    keywords: ["ai mock interview", "mock interview practice", "interview practice with feedback", "voice interview practice", "behavioral interview practice"],
    h1: { before: "AI mock interviews", mark: "for your role" },
    intro: "Answer questions based on your resume and the posting. Replay the interview and see where your answers could be clearer.",
    action: "Practise an interview",
    dashboardHref: "/dashboard/prep",
    openLabel: "Open interview prep",
    steps: [
      { title: "Set up the session", body: "Behavioural, portfolio walkthrough or salary conversation; warm-up, standard or tough; 6, 15 or 25 minutes." },
      { title: "Answer out loud", body: "The interviewer asks likely questions for this role and, depending on difficulty, follows up when an answer needs more." },
      { title: "Read the report", body: "Scores backed by quotes from your answers, a better answer for each question, and how you delivered it." },
    ],
    featuresHeading: "What your interview report covers",
    features: [
      { title: "Questions for this role", body: "Likely questions written from the posting and your resume, about 60% from the job and 40% from your experience." },
      { title: "Three difficulties", body: "Warm-up asks with no follow-ups, Standard follows up when an answer is vague, and Tough digs into your resume and follows up on most answers." },
      { title: "A report on substance", body: "Structure, specifics and numbers, ownership, relevance and confidence, every point backed by a quote from what you said." },
      { title: "A report on delivery", body: "Your pace in words per minute, long pauses, filler words, pitch variation and energy, with the moments that stood out flagged on the recording." },
      { title: "Replay and transcript", body: "Listen back with a synced transcript, and jump straight to the moment a note is about." },
      { title: "Practise the weak spots", body: "Start a new session on the questions you want another go at, straight from the report." },
    ],
    cost: {
      heading: "Your first interview is free. Practise as often as you like on Basic.",
      body: "Every plan gets the full report. Salary negotiation practice is on Pro and Ultra. Sessions use AI credits and can last 6, 15 or 25 minutes.",
    },
    priceNote: "One full mock interview free. Basic and up practise as often as they like. Salary practice on Pro and Ultra.",
    faq: [
      { q: "Which plan includes mock interviews?", a: "Every plan. Free includes one full mock interview with the full report. Basic and up practise as often as they like, and Pro and Ultra add salary negotiation practice. Sessions use AI credits." },
      { q: "What kinds of interview can I practise?", a: "Behavioural questions, a portfolio walkthrough and a salary conversation, on their own or combined, at three difficulties." },
      { q: "What does the report cover?", a: "Four tabs: Overall (scores, feedback per question and action items), Transcript, Delivery (pace, pauses, filler words, pitch and energy) and Positioning (how you come across, rated in words)." },
      { q: "Is the interview recorded?", a: "Yes, so the report can play back the moments it talks about, alongside a synced transcript." },
      { q: "Can I type instead of speaking?", a: "Interview prep is voice first, because interviews are spoken. The point is to hear how your answers sound." },
    ],
    related: ["resume", "tracker", "ats"],
  },
  {
    key: "tracker",
    slug: "job-application-tracker",
    name: "Job application tracker",
    card: "Keep track of applications, interviews and follow-ups.",
    metaTitle: "Job Application Tracker: Board, Follow-ups and Streaks | Remote Worldwide",
    metaDescription:
      "Track every job application on one board, from saved to offer. Follow-up reminders with drafted messages, a calendar and table view, and a weekly goal. Free.",
    keywords: ["job application tracker", "job search tracker", "track job applications", "job application organizer", "follow up after applying"],
    h1: { before: "Track every", mark: "job application" },
    intro: "See where each application stands, when to follow up and which interviews are coming up.",
    action: "Track my applications",
    dashboardHref: "/dashboard/tracker",
    openLabel: "Open the tracker",
    steps: [
      { title: "Add a job", body: "From a listing on the board, or by pasting any link or posting." },
      { title: "Move it along", body: "Drag cards from Saved to Applied, In conversation, Interviewing and Offer, or close them out as rejected, ghosted, withdrawn or declined." },
      { title: "Follow up on time", body: "Reminders come due after a week of silence, with a message drafted. You send it, then mark it sent." },
    ],
    featuresHeading: "Managing your applications",
    features: [
      { title: "Board, table or calendar", body: "Drag and drop on the board, sort in a table, or see what's due on a calendar." },
      { title: "Follow-ups that come due", body: "Seven days after you apply, after five quiet days mid-conversation, and a last nudge at fourteen. After thirty, close it as ghosted in one click." },
      { title: "Drafted follow-up messages", body: "A message ready to copy for each follow-up. Nothing is ever sent for you." },
      { title: "Fed by the rest of the toolkit", body: "Applications you finish in the apply wizard land here with the resume, score and letter you used, and the extension tracks the forms you submit." },
      { title: "Insights", body: "See where your applications actually go, stage by stage, so you know what to change." },
      { title: "Streaks and a weekly goal", body: "A weekly application goal and a streak, with one free freeze a week, to make showing up a little easier." },
    ],
    cost: {
      heading: "Free, on every plan.",
      body: "The tracker, follow-ups, drafts and streaks are all on the Free plan, so you never need to upgrade to keep your search in order.",
    },
    priceNote: "Free on every plan.",
    faq: [
      { q: "Is the job application tracker free?", a: "Yes. The board, follow-up reminders, drafts and streaks are free on every plan." },
      { q: "What stages does it track?", a: "Saved, Applied, In conversation, Interviewing and Offer on the board, plus four ways to close an application: rejected, ghosted, withdrawn or declined." },
      { q: "When are follow-ups due?", a: "Seven days after you apply, after five days of silence mid-conversation, and a last nudge at fourteen days. After thirty days you're offered to close it as ghosted." },
      { q: "Does it send follow-up emails for me?", a: "No. It drafts the message for you to copy and send yourself, then you mark it sent." },
      { q: "Can I track jobs from other sites?", a: "Yes. Paste a link or the posting into the job picker, or let the browser extension track it when you submit an application." },
    ],
    related: ["extension", "autofill", "interview"],
  },
  ...discoveryTools,
];

export const toolPath = (tool: Pick<Tool, "slug">) => `/tools/${tool.slug}`;
export const toolBySlug = (slug: string) => TOOLS.find((tool) => tool.slug === slug);
