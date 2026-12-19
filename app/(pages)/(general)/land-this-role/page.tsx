import MatchExample from "@/app/components/tools/MatchExample";
import type { Metadata } from "next";
import { absoluteUrl } from "@/app/lib/seo";
import { fetchLatestJobs, getAllActiveJobsCount } from "@/libs/query";
import { fetchCatalogue } from "@/app/lib/pricing/catalogue";
import type { BoardJob } from "@/app/components/waitlist/JourneyVisuals";
import { AskAct, MethodAct, ProofAct, boardJobs } from "@/app/components/story/Acts";
import OfferAct from "@/app/components/story/OfferAct";
import { BackToJob, LandHeadline, LandJobProvider, LandSub, StoryCta } from "@/app/components/story/StoryCta";

// The public board is cached. LandJobProvider reads the selected job in the browser.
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
    <LandJobProvider>
      <div className="bg-[#f9f8f1] text-primary">
        {/* The promise */}
        <section className="rw-split rw-wrap py-12 md:py-20"><div>
          <h1 className="isolate mx-auto max-w-[900px] text-balance text-[2.25rem] font-extrabold leading-[1.05] tracking-tight xs:text-5xl sm:text-[3.25rem] xl:text-6xl">
            <LandHeadline />
          </h1>
          <p className="mt-5 max-w-[620px] text-base leading-relaxed text-primary/70 md:text-lg">
            <LandSub />
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <StoryCta look="ink" />
            <BackToJob />
          </div>
          <p className="mt-4 text-sm text-primary/70">Free to start. No card needed.</p>
        </div><div className="rounded-3xl overflow-hidden br-bold"><MatchExample/></div></section>

        <MethodAct jobs={storyJobs} role={role} cta={<StoryCta look="lime" />} />

        <ProofAct count={count} jobs={jobs} />

        <OfferAct plans={plans} />

        <AskAct heading={<>Your next application can be your <span className="text-secondary">best one.</span></>} sub="Create a free account, score your resume against the job, and see what's missing.">
          <StoryCta look="lime" />
          <BackToJob className="text-white decoration-white/40 hover:decoration-secondary" />
        </AskAct>
      </div>
    </LandJobProvider>
  );
}
