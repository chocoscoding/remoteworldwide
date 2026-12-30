import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/app/lib/seo";
import "@/app/components/blog/post.css";

const COMPANY = "Remote Worldwide";
const CONTACT_EMAIL = "contact@remoteworldwide.net";
const JURISDICTION = "Nigeria";
const LAST_UPDATED = "26 December 2026";

// The page title takes the root template ("%s | Remote Worldwide"); social cards don't, so they get the full name.
const TITLE = "Privacy Policy";
const SHARE_TITLE = `${TITLE} | ${SITE_NAME}`;
const DESCRIPTION = `What ${SITE_NAME} collects, why we collect it, who we share it with, and how to get it back or get it deleted.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: absoluteUrl("/privacy-policy") },
  openGraph: {
    type: "website",
    title: SHARE_TITLE,
    description: DESCRIPTION,
    url: absoluteUrl("/privacy-policy"),
    siteName: SITE_NAME,
  },
  twitter: { card: "summary", title: SHARE_TITLE, description: DESCRIPTION },
};

const Mail = () => (
  <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold">
    {CONTACT_EMAIL}
  </a>
);

const sections: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "summary",
    title: "The short version",
    body: (
      <>
        <p>
          We use your information to help you find jobs, prepare applications and practise interviews. This policy covers {SITE_NAME},
          its browser extension and connected assistants. Our <Link href="/terms">Terms and Conditions</Link> explain how to use these
          services.
        </p>
        <p>
          You can manage your information in Settings or contact <Mail />. We do not sell your personal information.
        </p>
      </>
    ),
  },
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          {COMPANY} operates {SITE_URL} from {JURISDICTION}. We are responsible for the personal information described here. Contact{" "}
          <Mail /> with questions or requests.
        </p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <ul>
          <li>
            <strong>Account and profile.</strong> Your name, email, sign-in details, photo, location, skills, work history,
            preferences, plan and credit activity. A payment provider handles your card details.
          </li>
          <li>
            <strong>Job search.</strong> Resumes, documents, job links, saved roles, applications, answers, messages, contacts and
            files you share with us.
          </li>
          <li>
            <strong>Use of the service.</strong> Your IP address, device, sign-ins, pages visited and features used. Activity records
            exclude your resume text, answers and form entries. While signed in, your activity is linked to your account. While signed
            out, we link visits only if you allow analytics cookies.
          </li>
        </ul>
        <p>
          If you choose “Use my location”, we fill in a country based on your time zone. If that gives no result, your browser may ask
          for location access. Your precise coordinates stay on your device. You can change the country at any time. We use it for job searches and count
          Apply clicks by country. These counts do not tell us whether you submitted an application.
        </p>
      </>
    ),
  },
  {
    id: "why",
    title: "Why we use it",
    body: (
      <>
        <p>
          We use information to provide the features you request, process payments, offer support, prevent abuse, improve the service
          and meet our legal obligations. Where applicable, we rely on our agreement with you, our legitimate interests in running a
          safe service, legal duties or your consent. You can withdraw consent for optional features.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "Career tools and resume checks",
    body: (
      <>
        <p>
          When you use a career tool, we may process the resume, job description, questions and messages relevant to your request.
          Providers that help us analyse text, search public information or generate suggestions may receive the information needed for
          that task. Check any suggestions before using them. Our scores are estimates and do not decide whether an employer hires you.
        </p>
        <p id="resume-check">
          <strong>Check resume fit.</strong> When you submit a resume, we analyse its contents and look for your contact email. Our
          authorised team may review the submission to support your check, answer questions or help with a demo. The private review
          copy is scheduled for automatic deletion after 30 days. Resumes you separately save to your account have their own retention
          period.
        </p>
        <p>
          We use a protected record of your IP address to limit guest checks to one per address. We keep that record separately from
          your resume for as long as the limit applies. People sharing a network may share that free check.
        </p>
      </>
    ),
  },
  {
    id: "voice",
    title: "Voice and interview practice",
    body: (
      <>
        <p>
          Voice interviews are recorded. Your microphone can pick up background conversations, so choose a private place. We use the
          recording to provide playback, a transcript and feedback on your answers and delivery, including pace and pauses. We do not
          use your voice to identify you or infer your mood or origin.
        </p>
        <p>
          You can delete a practice session to remove its recording, transcript and report from your account. Temporary working copies
          expire within seven days. Voice providers may retain separate copies under their own policies.
        </p>
        <p>
          For voice conversations with our assistant, we keep the conversation text. We do not keep the audio. If you use dictation,
          your browser or device may send audio to its speech provider.
        </p>
      </>
    ),
  },
  {
    id: "your-network",
    title: "People in your network",
    body: (
      <>
        <p>
          If you import contacts, we keep the details you share, including names, roles, profile links, contact information and notes.
          We discard the import file after reading it. Referral searches may add publicly available professional details and estimated
          business emails, which are marked unverified.
        </p>
        <p>
          You can delete these contacts. We do not send outreach to them on your behalf. If your contact information appears here,
          write to <Mail /> to request correction or removal.
        </p>
      </>
    ),
  },
  {
    id: "extension",
    title: "Browser extension",
    body: (
      <>
        <p>
          The extension reads job and application pages to help you fill forms, recover drafts and track applications. It uses your
          profile, resume, saved answers and the fields on the page. Review the information before submitting it.
        </p>
        <p>
          Drafts exclude files, identity numbers and demographic answers. If you allow the extension to remember sensitive demographic
          answers, they stay in your browser. You can turn this off and clear the saved answers in extension settings. Submitted
          answers go to the employer.
        </p>
        <p>
          While you are signed in, we record which extension features you use and when, such as filling a form or opening your
          resumes, and when you add or remove the extension. This record never includes the sites you visit, what is on a page, or
          your questions, answers and files.
        </p>
      </>
    ),
  },
  {
    id: "others-see",
    title: "What others can see",
    body: (
      <>
        <p>
          Employers receive applications you submit and information shared through referrals and recommendations. If our team
          recommends you, the hiring team may see your name and answers. Connected assistants can access the information you authorise,
          including shared projects. You can revoke access in Settings.
        </p>
        <p>
          Members of your accountability group can see your name, photo, streak, activity totals, posts, votes and job offer updates,
          including the role and company. Members receive notices when someone joins. A person who invited you can see your name, when
          you joined and whether you became a paying member.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who we share information with",
    body: (
      <>
        <p>
          We share information with providers that help us run the site, store files, verify sign-ins, take payments, process career
          and voice requests, send emails and measure usage. They receive information needed for those services. We may also share
          information when required by law, to protect people or our rights, or as part of a business transfer.
        </p>
      </>
    ),
  },
  {
    id: "email",
    title: "Service emails and follow-ups",
    body: (
      <>
        <p>
          We send account, security, billing and service messages. After a resume check we may use the email on your resume to follow
          up about the check or a related demo. Only submit your own resume. A resume check does not subscribe you to promotional
          emails. If you receive a follow-up in error, contact <Mail />.
        </p>
        <p>
          Optional updates, including job digests, product news and offers, can be managed in Settings or through the unsubscribe link.
          You can still receive messages needed for your account or requested services.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <>
        <p>
          We use essential browser storage to keep you signed in, secure forms and remember preferences, including your chosen country
          and whether you used your free check. We remember cookie choices for one year and invite links for 30 days. Your browser may
          keep unsent drafts and recently viewed data.
        </p>
        <p>
          When you first visit, we set a cookie that records how you found us, such as the campaign link, the site that referred you
          and the first page you opened. It holds no personal ID and lasts up to 90 days. If you create an account, we save that
          information to it to understand where our users come from, and the cookie is removed.
        </p>
        <p>
          Optional analytics cookies help us understand how people use the site. You can refuse them. We also measure page visits and
          performance without cookies. Clearing browser storage resets local preferences but does not renew a used free check.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep information",
    body: (
      <>
        <ul>
          <li>
            Account content, saved documents and interview reports stay until you delete them or your account. We schedule resume-check
            review copies for deletion after 30 days.
          </li>
          <li>Application drafts expire 90 days after your last change or 30 days after you apply.</li>
          <li>
            Signed-in device records expire after 30 days of inactivity. Notifications expire after 90 days and usage records after 180
            days.
          </li>
          <li>
            We keep guide sign-ups until you request removal. We retain limited billing, email delivery and security records as needed
            for accounting, delivery preferences and abuse prevention.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights and controls",
    body: (
      <>
        <p>
          Use Settings → Privacy to download your data. Download uploaded files separately from Documents. To delete your account, go
          to Settings → Account. We lock the account immediately. You can cancel deletion within seven days.
        </p>
        <p>
          We keep de-identified credit records and a deletion record for 90 days to prevent accidental restoration. Providers may have
          their own retention periods. To request a copy, correction, deletion or restriction, or to object to processing, contact{" "}
          <Mail />. We may verify your identity and will respond within 30 days. You may also contact your local data protection
          authority.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Keeping your information safe",
    body: (
      <>
        <p>
          We protect information during transfer and limit access to people who need it for their work. You can review signed-in
          devices and sign them out. If a security incident affects you, we will notify you and the relevant authorities as required.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "Where we process information",
    body: (
      <>
        <p>
          We operate from {JURISDICTION}. Our providers may process information in other countries, including the United States and
          countries in the European Union. We use appropriate safeguards for international transfers, including contractual
          protections.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <>
        <p>
          Our service is for people aged 16 and older. If you believe a child under 16 has provided personal information, please
          contact <Mail /> so we can remove it.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <>
        <p>
          We will give reasonable notice of material changes. For any privacy question, request or complaint, email <Mail />.
        </p>
      </>
    ),
  },
];

const Page = () => (
  <div className="rw-doc min-h-screen">
    <div className="mx-auto max-w-[1120px] px-4 py-10 md:py-14 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
      <nav aria-label="On this page" className="mb-10 lg:sticky lg:top-24 lg:mb-0 lg:self-start">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary/55">On this page</p>
        <ol className="mt-3 space-y-1.5">
          {sections.map((section, i) => (
            <li key={section.id} className="flex gap-2 text-sm">
              <span className="w-4 flex-none text-right font-bold text-primary/35">{i + 1}</span>
              <a href={`#${section.id}`} className="text-primary/70 hover:text-primary hover:underline">
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <main className="min-w-0">
        <header className="mb-10">
          <h1 className="mt-5 text-[2.25rem] font-extrabold leading-[1.05] tracking-[-0.025em] text-primary md:text-[3.25rem]">
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-primary/70 md:text-lg">
            What we collect, why we collect it, who we share it with, and how to get it back or get it deleted.
          </p>
          <p className="mt-4 text-sm font-semibold text-primary/55">Last updated {LAST_UPDATED}</p>
        </header>
        <div className="post-prose">
          {sections.map((section, i) => (
            <section key={section.id} aria-labelledby={section.id}>
              <h2 id={section.id} className="scroll-mt-24">
                {i + 1}. {section.title}
              </h2>
              {section.body}
            </section>
          ))}
        </div>
      </main>
    </div>
  </div>
);

export default Page;
