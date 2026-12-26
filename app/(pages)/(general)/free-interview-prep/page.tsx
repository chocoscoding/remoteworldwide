import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { absoluteUrl, breadcrumbJsonLd, jsonLd, ORGANIZATION_ID } from "@/app/lib/seo";
import FaqList from "@/app/components/pricing/FaqList";
import FreePrepCta from "@/app/components/interview-prep/FreePrepCta";
import FloatingPrepCta from "@/app/components/interview-prep/FloatingPrepCta";
import HeroCall from "@/app/components/interview-prep/HeroCall";
import FeatureReel from "@/app/components/interview-prep/FeatureReel";
import Stakes from "@/app/components/interview-prep/Stakes";
import s from "@/app/components/interview-prep/freePrep.module.css";

// /free-interview-prep (owner, 2026-12-26, third pass: "this page doesn't sell"): a real person
// practising, then the report's features shown moving in a pinned reel (speaker diarization,
// delivery, diction, the rewrite, the scorecard), "there's no retake" (winging it against practised first), and one pulsing
// call to action. Short on words on purpose; the long answers live in the FAQ for search. Free's one
// full session (remoteworldwideai planService `requirePrepStart`) is the offer; every button signs up
// and drops into the prep flow with the add-a-role dialog open. Conversion: the "interview-prep"
// sign-in prompt on the admin's journey screen, and the steps after it in tracking/freePrepFunnel.ts.
// Photos: Unsplash License (no credit required). Static: nothing here reads a session or the board.

const PATH = "/free-interview-prep";
const TITLE = "Free Interview Prep: AI Mock Interview Practice, 100% Free | Remote Worldwide";
const DESCRIPTION =
  "Free interview prep for any job. Practise out loud with an AI interviewer that reads the posting and your resume, then get a full report on every answer. No card needed.";
const KEYWORDS = [
  "free interview prep",
  "free mock interview",
  "ai mock interview free",
  "interview practice",
  "practice interview questions",
  "mock interview online",
  "interview preparation",
  "behavioral interview practice",
  "remote job interview prep",
  "tell me about yourself practice",
];

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: KEYWORDS,
  alternates: { canonical: PATH },
  openGraph: { type: "website", url: absoluteUrl(PATH), title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
};

/** Questions people practise, for the marquee (and for search). */
const QUESTIONS = [
  "Tell me about yourself.",
  "Why should we hire you?",
  "Walk me through a project you owned end to end.",
  "Describe a conflict with a teammate.",
  "Tell me about a project that didn't go to plan.",
  "How do you work across time zones?",
  "What's your biggest weakness?",
  "Why do you want to work here?",
  "Tell me about a hard decision you made with little data.",
  "How do you prioritise when everything is urgent?",
  "What would you do in your first 90 days?",
  "Where do you see yourself in three years?",
];

const CLOSER_PHOTO = "https://images.unsplash.com/photo-1758521541324-d304c5303fe5?auto=format&fit=crop&w=1800&q=70";

const ROLES = [
  { title: "Remote software engineering jobs", href: "/jobs/software-engineer" },
  { title: "Remote product jobs", href: "/jobs/product" },
  { title: "Remote design jobs", href: "/jobs/design" },
  { title: "Remote data jobs", href: "/jobs/data" },
  { title: "Remote marketing jobs", href: "/jobs/marketing" },
  { title: "Remote sales jobs", href: "/jobs/sales" },
  { title: "Remote customer support jobs", href: "/jobs/customer-support" },
  { title: "Remote DevOps jobs", href: "/jobs/devops" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Is the interview prep really free?",
    a: "Yes. Create a free account and your first full mock interview, with its full report, costs nothing. No card and no trial. To practise as often as you like after that, Basic and up have no cap.",
  },
  {
    q: "What interviews can I prepare for?",
    a: "Any job you have a posting for: a first screen, a hiring manager round or a final interview. Paste the job link and the questions are written for that role and company. Behavioural questions and a portfolio walkthrough are on every plan; salary negotiation practice is on Pro and Ultra.",
  },
  {
    q: "How does the AI mock interview work?",
    a: "You talk to a voice interviewer in your browser. It asks one question at a time, listens to your answer, reacts the way a recruiter would, and follows up when an answer is vague. You can mute your microphone or type an answer if you need to.",
  },
  {
    q: "How long is a session?",
    a: "You choose 6, 15 or 25 minutes, and a warm-up, standard or tough interviewer. Warm-up has no follow-ups; tough pushes on every thin answer.",
  },
  {
    q: "What is in the report?",
    a: "Four tabs: Overall (your score, feedback on each answer and what to fix first), Transcript (synced to the recording), Delivery (pace, pauses, filler words, grammar and word choice) and Positioning (how you come across for the role). Free gets the full report, like every plan.",
  },
  {
    q: "Can I read my report again later?",
    a: "Yes. Every report stays in your account on every plan, including Free, until you delete it.",
  },
  {
    q: "Is my interview recorded?",
    a: "Yes, so the report can play back the moments it talks about. Your sessions are private to your account, and you can delete one at any time.",
  },
  {
    q: "Do I need to sign up?",
    a: "Yes, a free account keeps your questions, recording and report together. Sign up with Google, GitHub or email, and you go straight into the interview setup.",
  },
  {
    q: "What happens after my free interview?",
    a: "Your report stays yours. Basic and up practise as often as they like, with likely questions for each role, and Pro adds salary negotiation practice.",
  },
];

function softwareJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Free interview prep by Remote Worldwide",
    url: absoluteUrl(PATH),
    description: DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web browser",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "One full mock interview with its report, free with an account." },
    featureList: ["AI voice mock interview", "Questions from the job posting", "Feedback on every answer", "Delivery analysis", "Answers checked against your CV and application", "Speaker-separated transcript synced to the recording"],
    provider: { "@id": ORGANIZATION_ID },
  };
}

function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  };
}

export default function FreeInterviewPrepPage() {
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Features", path: "/tools" },
    { name: "Free interview prep", path: PATH },
  ]);
  const half = Math.ceil(QUESTIONS.length / 2);
  const rows = [QUESTIONS.slice(0, half), QUESTIONS.slice(half)];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(softwareJsonLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />
      <div className="overflow-x-clip bg-[#f9f8f1] text-primary">
        {/* 1. The laptop, mid-interview */}
        <section id="prep-hero" className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 pb-16 pt-10 md:pb-24 md:pt-16 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-6 text-xs font-semibold text-primary/55">
              <Link href="/tools" className="hover:text-primary">
                Features
              </Link>
              <span className="mx-1.5" aria-hidden>
                /
              </span>
              <span className="text-primary/80">Free interview prep</span>
            </nav>
            <p className="text-sm font-black uppercase tracking-[0.14em] text-primary/60">Free AI interview prep</p>
            <h1 className="mt-3 text-balance text-[clamp(2.5rem,7vw,4.25rem)] font-black leading-[0.95] tracking-[-0.035em]">
              Nail the interview before it&apos;s real.
            </h1>
            <p className="mt-6 max-w-[480px] text-lg leading-relaxed text-primary/75">
              Rehearse out loud with an AI interviewer that read the job, your CV and your application. Then see exactly what to fix.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <FreePrepCta placement="hero" />
              <span className="text-sm font-bold text-primary/60">No card. Any interview.</span>
            </div>
          </div>
          <HeroCall />
        </section>

        {/* 2. What the report catches, shown */}
        <FeatureReel />

        {/* 3. The stakes: winging it against practised first */}
        <Stakes />

        {/* Questions people practise, and the roles (both for search) */}
        <section className="pb-16 md:pb-24" aria-label="Interview questions you can practise">
          <div className="grid gap-3">
            {rows.map((row, i) => (
              <div key={i} className={cn(s.marquee, i === 1 && s.reverse)}>
                {[0, 1].map((copy) => (
                  <ul key={copy} className={s.track} aria-hidden={copy === 1}>
                    {row.map((q) => (
                      <li key={q} className="whitespace-nowrap rounded-full border-[1.5px] border-primary/20 bg-white px-5 py-3 text-[15px] font-bold">
                        “{q}”
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            ))}
          </div>
          <div className="mx-auto mt-10 flex max-w-[1240px] flex-wrap items-center gap-2 px-4">
            <span className="mr-2 text-sm font-bold text-primary/60">Need the interview first?</span>
            {ROLES.map((role) => (
              <Link key={role.href} href={role.href} className="rounded-full border border-primary/20 px-3.5 py-1.5 text-sm font-semibold hover:border-primary">
                {role.title}
              </Link>
            ))}
          </div>
        </section>

        {/* 4. The ask */}
        <section id="prep-ask" className="mx-auto max-w-[1240px] px-4 pb-16 md:pb-24" aria-labelledby="ask-heading">
          <div className="relative overflow-hidden rounded-[32px] border-[1.5px] border-primary bg-primary">
            <Image src={CLOSER_PHOTO} alt="" fill sizes="(min-width: 1240px) 1240px, 100vw" className="object-cover object-[70%_center]" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/0" />
            <div className="relative flex min-h-[440px] flex-col justify-center gap-8 p-8 text-white sm:p-12 md:min-h-[520px] md:p-16">
              <h2 id="ask-heading" className="max-w-[560px] text-balance text-[clamp(2.2rem,5.5vw,4rem)] font-black leading-[0.98] tracking-[-0.03em]">
                Your interview is coming. <span className="text-secondary">Practise it first.</span>
              </h2>
              <div>
                <FreePrepCta placement="footer" look="dark" pulse />
              </div>
            </div>
          </div>
        </section>
        {/* 5. Questions (long answers for search, folded) */}
        <section className="mx-auto max-w-[820px] px-4 pb-16 md:pb-24" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-3xl font-black tracking-tight md:text-4xl">
            Questions
          </h2>
          <FaqList items={FAQ} />
        </section>

      </div>
      <FloatingPrepCta />
    </>
  );
}
