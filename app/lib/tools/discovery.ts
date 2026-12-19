import type { Tool, ToolKey } from "./catalogue";

export type DiscoveryKey =
  | "agent"
  | "referrals"
  | "apply"
  | "autopilot"
  | "research"
  | "compare"
  | "github"
  | "score"
  | "ghost"
  | "momentum"
  | "proof"
  | "geography"
  | "integrity"
  | "watchlist";

type Pair = [string, string];
type Entry = {
  key: DiscoveryKey;
  slug: string;
  name: string;
  card: string;
  title: string;
  heading: Pair;
  intro: string;
  action: Pair;
  steps: Pair[];
  guide: string;
  tips: Pair[];
  access: Pair;
  faq: Pair[];
  related: ToolKey[];
};
function build(entry: Entry): Tool & { key: DiscoveryKey } {
  const section = ([title, body]: Pair) => ({ title, body });
  return {
    key: entry.key,
    slug: entry.slug,
    name: entry.name,
    card: entry.card,
    metaTitle: entry.title + " | Remote Worldwide",
    metaDescription: entry.intro,
    keywords: [entry.name, entry.title],
    h1: { before: entry.heading[0], mark: entry.heading[1] },
    intro: entry.intro,
    action: entry.action[0],
    dashboardHref: entry.action[1],
    openLabel: entry.action[0],
    steps: entry.steps.map(section),
    featuresHeading: entry.guide,
    features: entry.tips.map(section),
    cost: { heading: entry.access[0], body: entry.access[1] },
    priceNote: entry.access[1],
    faq: entry.faq.map(([q, a]) => ({ q, a })),
    related: entry.related,
  };
}

const entries: Entry[] = [
  {
    key: "referrals",
    slug: "job-referral-finder",
    name: "Job referral finder",
    card: "Find someone who could introduce you to the hiring team.",
    title: "Job Referral Finder for Remote Roles",
    heading: ["Find a way into", "the hiring team"],
    intro:
      "Start with a job you want. Look for people who know the team, check their connection to the role and draft a referral request in your own words.",
    action: ["Find referrals", "/dashboard/referrals"],
    steps: [
      ["Choose a role", "Save a posting so you can share the exact opening with a potential referrer."],
      ["Look for a connection", "Search for someone in the relevant team. Check their current position before reaching out."],
      ["Make a specific ask", "Mention one relevant project. Include the job link and give them room to decline."],
    ],
    guide: "What makes a referral request easy to answer?",
    tips: [
      ["A familiar problem", "If the team works on payments, mention a payment flow you improved and what changed."],
      [
        "A reason to ask this person",
        "A former teammate can speak to your work. A new contact might be better placed to explain the team.",
      ],
      ["An easy next step", "Offer to share a short resume. Ask whether they feel comfortable making an introduction."],
    ],
    access: ["Draft a request for free", "Use the message builder here. Contact search starts on Pro and can use credits."],
    faq: [
      ["Will the finder send my message?", "You decide whom to contact and send the message from your own account."],
      ["Does a match mean someone will refer me?", "No. Verify that they still work there and ask before using their name."],
    ],
    related: ["research", "apply", "tracker"],
  },
  {
    key: "apply",
    slug: "ai-job-application",
    name: "Apply with AI",
    card: "Prepare a resume and answers for a specific opening.",
    title: "AI Job Application Assistant",
    heading: ["Apply with AI,", "in your own words"],
    intro:
      "Prepare an AI job application around one posting. Match your resume to the requirements, draft answers from your experience and review the details before applying.",
    action: ["Prepare an application", "/dashboard/apply"],
    steps: [
      ["Choose the job", "Start with a saved role or import the posting you want to work on."],
      ["Pick a resume", "Choose the version closest to the role and check which skills need more evidence."],
      [
        "Review the application",
        "Read each response, correct any assumptions and follow the employer’s submission instructions.",
      ],
    ],
    guide: "Three details worth a second look",
    tips: [
      ["Requirements", "Separate required skills from preferred ones. Use an example that shows how you used a skill."],
      ["Personal answers", "Check location, start date and work authorization yourself."],
      ["Application record", "After you submit, check the tracker for the role and the version you sent."],
    ],
    access: [
      "Start with your profile",
      "Use Apply with AI on Pro or Ultra. AI drafting and tailoring can use credits.",
    ],
    faq: [
      [
        "What if I have several resumes?",
        "Select the document that fits this opening before drafting. You can review changes before using them.",
      ],
      [
        "Will opening the assistant submit an application?",
        "No. This flow starts with a single role. Set up a separate routine for automated applications.",
      ],
    ],
    related: ["autopilot", "cover", "tracker"],
  },
  {
    key: "agent",
    slug: "ai-job-search-agent",
    name: "RemoteWorldwide Agent",
    card: "Plan your search and work on applications in one chat.",
    title: "AI Job Search Agent for Remote Work",
    heading: ["Meet your AI", "job search agent"],
    intro:
      "Ask RemoteWorldwide Agent to find remote roles, research employers and prepare applications. Keep separate projects for each career goal and review actions in chat.",
    action: ["Open Agent", "/dashboard/agent"],
    steps: [
      ["Set a goal", "Tell Agent your target role, country and any time zone limits."],
      ["Give it context", "Create a project for that search. Attach only the documents you want to use."],
      ["Review the next action", "Read the proposed action and credit estimate. Change the request or approve it when ready."],
    ],
    guide: "Keep two searches separate",
    tips: [
      [
        "A project for each goal",
        "A management application may need different examples from a hands-on engineering application.",
      ],
      ["The right documents", "Link a resume to keep changes in sync or copy it to edit a separate version."],
      ["A spending ceiling", "Set an account budget and individual routine limits against the same credit balance."],
    ],
    access: [
      "Chat within your plan",
      "Paid actions use your credit balance. Review the cost and set limits from Agent settings.",
    ],
    faq: [
      ["Can I use Agent without another AI app?", "Yes. Open Agent in the RemoteWorldwide dashboard and start a chat."],
      [
        "Can I continue in another assistant?",
        "Connect an MCP client and choose which projects it can access. Keep sensitive projects private.",
      ],
    ],
    related: ["research", "autopilot", "apply"],
  },
  {
    key: "autopilot",
    slug: "job-application-autopilot",
    name: "Job application Autopilot",
    card: "Set recurring searches, limits and application rules.",
    title: "Job Application Autopilot for Remote Jobs",
    heading: ["Put repeat searches", "on Autopilot"],
    intro:
      "Create a job application routine with target titles, country, minimum hiring score and a daily limit. Choose a resume and control how it can be tailored.",
    action: ["Set up Autopilot", "/dashboard/mcp?view=autopilot"],
    steps: [
      ["Define a match", "Choose job titles and a country where you can work. Set a minimum company hiring score."],
      ["Set the boundaries", "Pick a resume, a tailoring policy and a daily application limit you can review."],
      ["Monitor the queue", "Review held applications and pause the routine when your availability changes."],
    ],
    guide: "When a routine should wait",
    tips: [
      ["Unclear location", "A remote label alone cannot establish whether an employer can hire in your country."],
      ["Unsupported forms", "Some applications need a manual step. Check the queue for anything requiring attention."],
      ["A change in direction", "Pause a routine before changing your target role or starting a new search."],
    ],
    access: [
      "Approve each submission on Pro",
      "Ultra can submit automatically on supported forms when you enable it. Paid actions draw from the same balance as Agent.",
    ],
    faq: [
      [
        "Can I cap daily applications?",
        "Yes. The routine form shows your available daily range. Start small and inspect the first matches.",
      ],
      [
        "Does a routine guarantee submission?",
        "No. Matching jobs, eligibility, approval settings and form support all affect what can be submitted.",
      ],
    ],
    related: ["apply", "score", "agent"],
  },
  {
    key: "research",
    slug: "ai-job-research",
    name: "AI job research",
    card: "Research the company, team and people behind a posting.",
    title: "AI Job Research and Employer Research",
    heading: ["Research the team", "behind the job"],
    intro:
      "Use AI to research a potential employer, look for team leads and check recent public statements. Turn the evidence into better questions for your interview.",
    action: ["Research an employer", "/dashboard/agent?tool=research_employer"],
    steps: [
      ["Name the employer", "Use the company name on the posting. Check its website if several businesses have the same name."],
      ["Narrow the team", "Enter a department and, if known, a person. Run the research from Agent."],
      ["Inspect the sources", "Confirm dates and titles. Turn one relevant finding into a question for the hiring manager."],
    ],
    guide: "What to look for before an interview",
    tips: [
      ["Team priorities", "Compare a recent product announcement with the responsibilities in the role."],
      ["Reporting lines", "A leadership title is a clue. Ask who owns the project and who would manage the role."],
      ["Changing needs", "Check the date on each source. An old expansion plan may have changed."],
    ],
    access: [
      "Start with the public record",
      "See public scores for free. Pro adds employer research and hiring history.",
    ],
    faq: [
      [
        "Does research identify the hiring manager?",
        "It can suggest possible leads based on public information or saved contacts. Confirm responsibility with the company.",
      ],
      [
        "What if there are few public sources?",
        "Ask the recruiter about the team’s goals, why the role opened and what success looks like after three months.",
      ],
    ],
    related: ["referrals", "momentum", "interview"],
  },
  {
    key: "compare",
    slug: "resume-job-comparison",
    name: "Resume job comparison",
    card: "Compare your resume against up to three openings.",
    title: "Compare One Resume Against Multiple Jobs",
    heading: ["One resume.", "Up to three jobs."],
    intro:
      "Compare the same resume against up to three job descriptions. See how your match score and experience gaps change so you can decide where to apply first.",
    action: ["Choose jobs", "#try-tool"],
    steps: [
      ["Add your resume", "Paste text or upload a PDF, Word document or text file. Use the same version throughout."],
      ["Pick your shortlist", "Choose a job on the board. Add up to two more roles for comparison."],
      ["Review the differences", "Switch between results and read the gaps for each job before choosing your first application."],
    ],
    guide: "When scores are close",
    tips: [
      ["Check eligibility first", "Make sure both roles are open to your location and working hours."],
      [
        "Read the gaps",
        "A missing keyword may be easy to fix. A required qualification you lack calls for a different decision.",
      ],
      ["Weigh the work", "Look at the actual responsibilities and scope of the role before prioritizing a higher score."],
    ],
    access: [
      "One free guest check per IP address",
      "Compare several jobs on Basic and above. Each successful check uses one credit per job, including repeat checks.",
    ],
    faq: [
      [
        "Can I compare different resumes?",
        "This comparison uses one resume and multiple jobs. Run another check to see how a revised resume performs.",
      ],
      ["Is the score a prediction?", "It measures fit against the job text. The employer makes its own screening decisions."],
    ],
    related: ["ats", "resume", "apply"],
  },
  {
    key: "github",
    slug: "github-to-resume",
    name: "GitHub to resume",
    card: "Turn your own public commits into resume bullet points.",
    title: "GitHub to Resume Bullet Builder",
    heading: ["Turn GitHub work into", "resume bullets"],
    intro:
      "Find your contributions in a public GitHub repository. Pick a commit, explain what changed for users and edit a resume bullet grounded in your own work.",
    action: ["Find my commits", "#try-tool"],
    steps: [
      ["Identify the project", "Enter a public repository and the GitHub username associated with your commits."],
      [
        "Choose a contribution",
        "Review the commit and describe your part in it. Separate your work from the team’s overall result.",
      ],
      ["Describe the impact", "Add a result you can support, edit the bullet and copy it into your resume."],
    ],
    guide: "Show what changed for someone",
    tips: [
      ["Start with an action", "Replace a vague ticket number with what you built, fixed or tested."],
      ["Explain the constraint", "If a fix mattered on slow networks, say what users experienced and how you addressed it."],
      [
        "Use defensible results",
        "Include measured improvements only when you can explain the measurement. A clear qualitative result also works.",
      ],
    ],
    access: [
      "Preview one commit for free",
      "Basic reads up to 30 public commit summaries from GitHub. You can also write a contribution manually. Only share work you have permission to discuss.",
    ],
    faq: [
      [
        "Can I use a private repository?",
        "The importer reads public history only. For private projects, enter a non-confidential summary manually. Never paste code, credentials or client data.",
      ],
      [
        "Why is my commit missing?",
        "The lookup checks recent commits on the default branch attributed to the username. Squashed changes and commits linked to a different account may be missing.",
      ],
    ],
    related: ["resume", "ats", "agent"],
  },
  {
    key: "score",
    slug: "company-hiring-score",
    name: "Company Hiring Score",
    card: "Check a company’s hiring score before applying.",
    title: "Company Hiring Score Lookup",
    heading: ["Check a company’s", "hiring score"],
    intro:
      "Look up an employer’s Company Hiring Score from 1 to 100. Read any public explanation and check its hiring record before investing time in an application.",
    action: ["Find a company", "#try-tool"],
    steps: [
      ["Find the employer", "Search by company name and open the matching profile."],
      ["Read the circle", "The number on the company logo shows its current score. Look for an explanation below."],
      ["Check the context", "Look at confirmed hires and recent listings. Consider following the company for changes."],
    ],
    guide: "How to read a hiring score",
    tips: [
      ["80 to 100 · Green", "Every company starts at 100. A high score alone does not establish recent hiring."],
      ["50 to 79 · Yellow", "Read any public explanation and check the employer’s recent activity."],
      ["1 to 49 · Red", "Review the posting carefully and confirm the vacancy before committing to a long hiring process."],
    ],
    access: ["Public on company and job pages", "You can read scores without an account. Watch for changes on Pro."],
    faq: [
      [
        "Who changes the score?",
        "RemoteWorldwide administrators review hiring signals and adjust the number. They may publish an explanation.",
      ],
      [
        "Is it my chance of getting hired?",
        "No. It describes the employer’s hiring record. Resume fit is a separate assessment of your experience against a posting.",
      ],
    ],
    related: ["proof", "watchlist", "ghost"],
  },
  {
    key: "ghost",
    slug: "ghost-job-detector",
    name: "Ghost job detector",
    card: "Check for repeated listings and reopened roles.",
    title: "Ghost Job Detector and Reposting History",
    heading: ["Could this be", "a ghost job?"],
    intro:
      "Check an employer’s listing history for repeated or reopened jobs. See when a role first appeared and what to verify before you spend time applying.",
    action: ["Check reposts", "#try-tool"],
    steps: [
      ["Search the employer", "Use the company behind the vacancy. A staffing firm may have a separate record."],
      ["Look for repeats", "Compare first-seen dates and repeat counts with the posting you found."],
      ["Confirm that hiring is active", "Check the original careers page or ask a recruiter whether interviews are underway."],
    ],
    guide: "Why a vacancy might appear again",
    tips: [
      ["An expanding team", "The company may be filling several similar positions from a single posting."],
      ["An ongoing pipeline", "Some teams collect resumes throughout the year. Ask about a target start date."],
      ["A changed brief", "Check the listing history for a shift in scope or location before reusing a previous application."],
    ],
    access: [
      "Check recorded reposts on Pro",
      "Coverage depends on listings we have observed. A repeat is a reason to investigate, never proof that a vacancy is fake.",
    ],
    faq: [
      [
        "Can this prove a job is a ghost job?",
        "No. Only the employer can confirm its intent. The detector shows patterns in recorded listings.",
      ],
      [
        "Does an empty history mean it is safe?",
        "No. A new role, a different application link or limited coverage can leave a gap in the record.",
      ],
    ],
    related: ["integrity", "proof", "momentum"],
  },
  {
    key: "momentum",
    slug: "hiring-momentum",
    name: "Hiring momentum",
    card: "Compare new openings across two 30-day periods.",
    title: "Hiring Momentum by Company and Team",
    heading: ["Where is hiring", "picking up?"],
    intro:
      "Compare new openings in the last 30 days with the previous 30 days. See which teams are posting roles and decide which employers to follow.",
    action: ["Compare openings", "#try-tool"],
    steps: [
      ["Pick a company", "Find an employer you are considering and select its record."],
      ["Compare periods", "Read both counts. An increase from a small base can look larger than it is."],
      ["Look at the team", "Check whether the new roles are in your field, then open the company’s current jobs."],
    ],
    guide: "What the numbers tell you",
    tips: [
      ["New roles", "The comparison counts distinct openings first seen in each period."],
      ["Team activity", "A company can be hiring in sales while engineering slows down. Check the breakdown where available."],
      [
        "Limited coverage",
        "A recently added employer may have incomplete history. Read the dates before treating a change as a trend.",
      ],
    ],
    access: [
      "Hiring activity on Pro",
      "Compare recorded openings on Pro and above. Visit the employer profile to read current job descriptions.",
    ],
    faq: [
      [
        "Are openings the same as hires?",
        "No. An opening is an advertised position. Hiring Proof counts confirmed hires separately.",
      ],
      [
        "Does a decline mean a hiring freeze?",
        "A quieter month may reflect timing or incomplete coverage. Confirm the current status of the role you want.",
      ],
    ],
    related: ["proof", "geography", "watchlist"],
  },
  {
    key: "proof",
    slug: "hiring-proof",
    name: "Hiring Proof",
    card: "See confirmed hires and the most recent hire date.",
    title: "Hiring Proof and Confirmed Company Hires",
    heading: ["Has this company", "hired recently?"],
    intro:
      "Check how many hires RemoteWorldwide has confirmed for an employer in the past 90 days and see the most recent confirmed hire date on record.",
    action: ["Look up confirmed hires", "#try-tool"],
    steps: [
      ["Find an employer", "Choose the right company when similar names appear."],
      ["Read the count", "The rolling 90-day total shows recent confirmed hiring activity."],
      ["Check the date", "The latest confirmed hire can predate that period. Use the date to understand a zero count."],
    ],
    guide: "What counts as Hiring Proof?",
    tips: [
      ["Reviewed records", "Only RemoteWorldwide administrators can publish a confirmed hire."],
      ["Privacy", "The public view shows counts and dates. Candidate identities and private evidence stay out of the report."],
      ["Coverage", "Some employers hire outside the records available to us. Treat missing evidence as unknown."],
    ],
    access: ["Hiring proof on Pro", "Read public scores for free. Pro includes confirmed hires and dates."],
    faq: [
      ["Can an employer add its own hires?", "Only RemoteWorldwide administrators can add confirmed hires to this record."],
      [
        "Why can a company have a score of 100 with no confirmed hires?",
        "Companies start at 100. Confirmed hires are tracked separately and require supporting evidence.",
      ],
    ],
    related: ["score", "geography", "momentum"],
  },
  {
    key: "geography",
    slug: "geographic-hiring-history",
    name: "Geographic hiring history",
    card: "See where an employer has hired before.",
    title: "Company Hiring History by Country",
    heading: ["Where has this team", "hired before?"],
    intro:
      "Look up countries where an employer has confirmed hires. Compare past hiring locations with a remote job’s current residency and work authorization requirements.",
    action: ["Check countries", "#try-tool"],
    steps: [
      ["Select a company", "Search by its name and open the country breakdown."],
      ["Find your country", "Look for an eligible public total. Smaller groups are omitted to protect privacy."],
      ["Read today’s posting", "Confirm the current location rules, time zone overlap and employment arrangement."],
    ],
    guide: "Before ruling a company in or out",
    tips: [
      ["Historical evidence", "A previous hire shows the employer has hired there before. Teams and policies can change."],
      ["Missing countries", "We show a country once it has at least three confirmed hires on record for that company."],
      [
        "Current eligibility",
        "A role may require local payroll, a specific time zone or existing work authorization. Ask if the wording is unclear.",
      ],
    ],
    access: ["Explore country totals on Pro", "Read aggregate hiring history without sharing your own location."],
    faq: [
      [
        "Is this a list of countries where I can apply?",
        "No. Read the locations in the current posting to determine eligibility.",
      ],
      [
        "Does a past hire prove visa sponsorship?",
        "No. A hire may already have had authorization. Look for sponsorship terms in the posting.",
      ],
    ],
    related: ["proof", "momentum", "research"],
  },
  {
    key: "integrity",
    slug: "job-listing-integrity",
    name: "Job listing integrity",
    card: "Review recorded changes to job postings.",
    title: "Job Listing Integrity and Change History",
    heading: ["What changed in", "the job listing?"],
    intro:
      "Review an employer’s recent listing changes. Compare recorded details and dates before you reuse a saved job description or follow an older application link.",
    action: ["Review changes", "#try-tool"],
    steps: [
      ["Select the employer", "Find the company that posted the role."],
      ["Locate the job title", "Open a dated change to see the previous and updated details where available."],
      ["Review your application", "Recheck any affected answers and follow the current posting before submitting."],
    ],
    guide: "When a change matters",
    tips: [
      ["Location", "A narrower region can affect eligibility even when the role stays remote."],
      ["Role details", "Updated responsibilities may change which achievements you want to highlight."],
      ["Listing status", "A closed or reopened posting is worth checking directly with the employer."],
    ],
    access: [
      "Listing history on Pro",
      "The report shows up to 20 recent recorded changes for an employer. Earlier edits may be unavailable.",
    ],
    faq: [
      [
        "Can I see every edit?",
        "Only changes observed in tracked fields appear. Edits made before tracking started may be missing.",
      ],
      [
        "Does an edit mean a posting is misleading?",
        "Employers often correct or clarify listings. Read what changed and ask about any material difference.",
      ],
    ],
    related: ["ghost", "watchlist", "score"],
  },
  {
    key: "watchlist",
    slug: "company-hiring-watchlist",
    name: "Company hiring watchlist",
    card: "Get notified when an employer’s hiring score changes.",
    title: "Company Hiring Watchlist and Score Alerts",
    heading: ["Follow changes to", "hiring scores"],
    intro:
      "Watch an employer’s hiring score and get an account notification when it changes. See the previous score, the new score and any public explanation.",
    action: ["Find a company to watch", "#try-tool"],
    steps: [
      ["Find a company", "Search for an employer you are following or have already applied to."],
      ["Watch the score", "Sign in and choose Watch score. Your selection stays with your account."],
      ["Review updates", "Open a score notification to revisit the company and decide whether to follow up."],
    ],
    guide: "A watchlist for your shortlist",
    tips: [
      ["Before applying", "Follow companies you would consider for your next move."],
      ["During interviews", "Use a change as a prompt to revisit the evidence and clarify hiring timelines."],
      ["After your search", "Choose Stop watching on any company you no longer want to follow."],
    ],
    access: [
      "Follow a score on Pro",
      "Company profiles are public. Pro and Ultra include hiring score notifications.",
    ],
    faq: [
      [
        "Will I get alerts for every opening?",
        "This watchlist covers changes to company hiring scores. Job alerts are separate.",
      ],
      ["How do I unsubscribe?", "Search for the company again or open its profile while signed in. Choose Stop watching."],
    ],
    related: ["score", "momentum", "integrity"],
  },
];

export const discoveryTools = entries.map(build);
export const isDiscovery = (key: ToolKey): key is DiscoveryKey => discoveryTools.some((tool) => tool.key === key);
