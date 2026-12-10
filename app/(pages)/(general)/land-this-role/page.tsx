import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { absoluteUrl } from "@/app/lib/seo";
import { fetchLatestJobs, getAllActiveJobsCount } from "@/libs/query";
import { fetchCatalogue } from "@/app/lib/pricing/catalogue";
import CheckChip from "@/app/components/marketing/CheckChip";
import Eyebrow from "@/app/components/marketing/Eyebrow";
import SmoothScroll from "@/app/components/waitlist/SmoothScroll";
import type { BoardJob } from "@/app/components/waitlist/JourneyVisuals";
import { AskAct, MethodAct, ProblemAct, ProofAct, boardJobs } from "@/app/components/story/Acts";
import OfferAct from "@/app/components/story/OfferAct";
import { BackToJob, FloatingCta, LandHeadline, LandJobProvider, LandSub, StoryCta } from "@/app/components/story/StoryCta";

// What RemoteWorldwide does for one job (sales plan, 2026-12-09): where the job page's second-Apply
// popup's "Show me how" lands (`?job=<slug>`), and a page of its own without one. Told as the site's
// landing story: promise, problem, method, proof, offer, ask, with the ask after every act and a
// floating one between. A static page, rebuilt hourly for the live count and board; the job named in
// the address is read in the browser (LandJobProvider), never on the server, so the page stays cached.

const TITLE = "Land this role | Remote Worldwide";
const DESCRIPTION =
  "Get the job, not just apply to it: score your resume against the posting, send a resume and cover letter written for it, and rehearse the interview out loud.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/land-this-role" },
  openGraph: { type: "website", url: absoluteUrl("/land-this-role"), title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
};

export const revalidate = 3600;

// The problem paragraph's variable Manrope, as on the tool pages (stress words thicken as they're read).
const storyFont = Manrope({ subsets: ["latin"], display: "swap" });

/** The role the method's pictures follow when the board has none to lend. */
const STORY_ROLE = "Senior Product Designer";

async function readBoard(): Promise<{ count: number | null; jobs: BoardJob[] }> {
  const [counted, latest] = await Promise.all([
    getAllActiveJobsCount().catch(() => ({ count: null })),
    fetchLatestJobs(24).catch(() => ({ data: [] })),
  ]);
  return { count: counted.count, jobs: boardJobs("data" in latest && Array.isArray(latest.data) ? latest.data : []) };
}

export default async function LandThisRolePage() {
  const [{ count, jobs }, { plans }] = await Promise.all([readBoard(), fetchCatalogue()]);
  const design = jobs.find((job) => /design/i.test(job.title));
  const role = design?.title ?? jobs[0]?.title ?? STORY_ROLE;
  const storyJobs: BoardJob[] = jobs.length > 0 ? jobs : [{ title: STORY_ROLE, company: "A remote-first team", logo: null, region: "Anywhere in the world" }];

  return (
    <SmoothScroll>
      <LandJobProvider>
        <div className="bg-[#f9f8f1] text-primary">
          {/* The promise */}
          <section className="mx-auto max-w-[1000px] px-4 pb-12 pt-10 text-center md:pb-16 md:pt-16">
            <Eyebrow>For the role you want</Eyebrow>
            <h1 className="isolate mx-auto mt-6 max-w-[900px] text-balance text-[2.25rem] font-extrabold leading-[1.05] tracking-tight xs:text-5xl sm:text-[3.25rem] xl:text-6xl">
              <LandHeadline />
            </h1>
            <p className="mx-auto mt-5 max-w-[620px] text-base leading-relaxed text-primary/70 md:text-lg">
              <LandSub />
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <StoryCta look="ink" />
              <BackToJob />
            </div>
            <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-6 text-sm font-medium text-primary/75">
              {["Free to start", "No card needed"].map((item) => (
                <li key={item} className="flex min-h-[44px] items-center gap-2.5">
                  <CheckChip size="sm" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <ProblemAct animated fontClassName={storyFont.className} cta={<StoryCta look="lime" />} />

          <MethodAct animated jobs={storyJobs} role={role} cta={<StoryCta look="lime" />} />

          <ProofAct count={count} jobs={jobs} cta={<StoryCta look="ink" />} />

          <OfferAct plans={plans} />

          <AskAct heading={<>Your next application can be your <span className="text-secondary">best one.</span></>} sub="Create a free account, score your resume against the job, and see what's missing.">
            <StoryCta look="lime" />
            <BackToJob className="text-white decoration-white/40 hover:decoration-secondary" />
          </AskAct>
        </div>
        <FloatingCta />
      </LandJobProvider>
    </SmoothScroll>
  );
}
