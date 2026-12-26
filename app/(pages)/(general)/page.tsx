import Header from "@/app/components/Header";
import JobListSection from "./JobListSection";
import Link from "next/link";
import { fetchLatestJobs, getAllActiveJobsCount } from "@/libs/query";
import type { Metadata } from "next";
import { absoluteUrl } from "@/app/lib/seo";
import { StoryCta } from "@/app/components/story/StoryCta";
import { JOB_BROWSE } from "@/app/lib/navigation/siteNav";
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
const getLatestJobs = async () => {
  try {
    const latestJobs = await fetchLatestJobs(10);
    return latestJobs.data;
  } catch {
    return [];
  }
};
// Null when the count can't be read: the jobs link omits the count rather than show a made-up number.
const getCounts = async (): Promise<number | null> => {
  try {
    const latestJobs = await getAllActiveJobsCount();
    return typeof latestJobs.count === "number" ? latestJobs.count : null;
  } catch {
    return null;
  }
};
export default async function Home() {
  const [count, latestJobs] = await Promise.all([getCounts(), getLatestJobs()]);
  return (
    <main className="rw-public rw-home">
      <Header count={count} />
      <JobListSection latestJobs={latestJobs} count={count} />
      <div className="rw-wrap rw-browse">
        {JOB_BROWSE.map((section) => (
          <section key={section.label}>
            <h2>{section.label}</h2>
            <div>
              {section.links.map((link) => (
                <Link className="rw-pill" href={link.href} key={link.href}>
                  {link.title}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
      <section className="rw-dark">
        <div className="rw-wrap rw-split">
          <div>
            <h2>
              Make each application <mark>count.</mark>
            </h2>
            <StoryCta look="lime" />
          </div>
          <ol className="rw-steps">
            <li>Find a role you can take from where you live.</li>
            <li>Check your resume against the posting and tailor your application.</li>
            <li>
              <span>
                Track replies and practise for the interview.{" "}
                <Link href="/free-interview-prep" className="text-secondary underline decoration-secondary/50 underline-offset-4 hover:decoration-secondary">
                  Interview prep is free
                </Link>
              </span>
            </li>
          </ol>
        </div>
      </section>
    </main>
  );
}
