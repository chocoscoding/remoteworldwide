import Header from "@/app/components/Header";
import ToolsMarquee from "@/app/components/ToolsMarquee";
import JobListSection from "./JobListSection";
import Link from "next/link";
import { fetchLatestJobs, getAllActiveJobsCount } from "@/libs/query";
import type { Metadata } from "next";
import { absoluteUrl } from "@/app/lib/seo";
import { AskAct, MethodAct, ProblemAct, ProofAct, boardJobs } from "@/app/components/story/Acts";
import { StoryCta } from "@/app/components/story/StoryCta";
export const revalidate = 86400; // 3600 * 24


const TITLE = "Remote Worldwide: Worldwide Remote Jobs and AI Job Tools";
const DESCRIPTION =
  "Explore remote jobs and their location requirements, plus AI tools to help you apply: tailored resumes, ATS checks, cover letters and voice mock interviews. Start free.";
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: absoluteUrl("/"), title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
};
// 24: the first 10 are the latest-jobs list, all of them the proof act's moving rails.
const getLatestJobs = async () => {
  try {
    const latestJobs = await fetchLatestJobs(24);
    return latestJobs.data;
  } catch {
    return [];
  }
};
// Null when the count can't be read: the hero leaves the line out rather than show a made-up number.
const getCounts = async (): Promise<number | null> => {
  try {
    const latestJobs = await getAllActiveJobsCount();
    return typeof latestJobs.count === "number" ? latestJobs.count : null;
  } catch {
    return null;
  }
};
/**
 * The hero (search, open positions, logos) and the marquee, then the sales story's acts (sales plan,
 * 2026-12-09): problem, method and proof, still server markup with no motion JavaScript so the page
 * stays light; then the latest jobs, and the ask.
 */
export default async function Home() {
  const [jobsCount, rows] = await Promise.all([getCounts(), getLatestJobs()]);
  const latestJobs = rows.slice(0, 10);
  const storyJobs = boardJobs(rows);

  return (
    <main>
      {/* the header of the page */}
      <Header count={jobsCount} />
      <ToolsMarquee />
      <div className="bg-[#f9f8f1] pb-20 text-primary md:pb-24">
        <ProblemAct cta={<StoryCta look="lime" />} />
        <MethodAct jobs={storyJobs} role={storyJobs[0]?.title ?? ""} cta={<StoryCta look="ink" />} />
        <ProofAct count={jobsCount} jobs={storyJobs} cta={<StoryCta look="ink" />} />
      </div>
      <br />
      <section className="w-full max-w-[1200px] m-auto px-3 xl:px-0">
        <h3 className="text-xl md:text-2xl xl:text-3xl font-bold">Explore latest and exciting jobs now</h3>
        <br />

        {/* few jobs list */}
        <JobListSection latestJobs={latestJobs} />
        <div className="w-full flex-col flex items-center justify-center">
          <Link
            href={"/jobs"}
            className="bg-secondary drop-shadow-secondary2 text-primary px-16 py-3 text-lg font-bold rounded-md my-1">
            View all jobs
          </Link>
        </div>
      </section>

      <AskAct
        heading={
          <>
            Your next application can be your <span className="text-secondary">best one.</span>
          </>
        }
        sub="Create a free account, score your resume against a job, and see what's missing.">
        <StoryCta look="lime" />
      </AskAct>

      {/* <div className="w-full justify-center items-center p-2 my-10 mt-30">
        <h3 className="w-full text-xl font-bold text-neutral-600 relative top-10 left-5">Testimonials</h3>
        <StaggerTestimonials />
      </div> */}
      <br />
    </main>
  );
}
