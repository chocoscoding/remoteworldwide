import { FilterProvider } from "@/provider/FilterProvider";
import Client from "../Client";
import { Suspense } from "react";
import { getFilters } from "@/libs/query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { absoluteUrl } from "@/app/lib/seo";
import { backendCachedWithCount, BOARD_TAGS } from "@/app/lib/backend";
import { pageParam } from "@/app/lib/landing/catalogue";
import type { BoardJobItem } from "@/app/lib/jobs/searchJobs";
import type { InitialJobs } from "@/app/components/main/JobsContainerForSearch";
import BoardHeading from "./BoardHeading";

// The job board, shared by ./page.tsx (/jobs) and ./p/[page] (/jobs?page=N, filtered or not, which
// next.config.mjs rewrites into the path; the archive stays on /jobs). Both are cached pages: until 2026-12-24 /jobs read the
// query string and the visitor's cookie (for ads), so every visit, crawl and navbar prefetch was a
// function run (21K in 5 days, Vercel). Now the server renders the open board's page; a filtered
// address shows it at once and JobsContainerForSearch fetches the filtered list from the browser
// (/api/jobs goes straight to the backend). Ads are decided by the backend per viewer (AdSlot asks
// /api/ads, which sends nothing to Basic and up), so the page no longer reads the cookie.
// Rebuilt at most once an hour, or when a listing write expires BOARD_TAGS.jobs (libs/query.ts).

const boardCache = { revalidate: 3600, tags: [BOARD_TAGS.jobs, BOARD_TAGS.companies] };
const DESCRIPTION =
  "Browse current remote jobs worldwide. Filter by role, eligible country, salary, employment type and supported visa sponsorship.";

async function boardJobs(page: number): Promise<InitialJobs | undefined> {
  const query = page > 1 ? `page=${page}` : "";
  try {
    const { data, count } = await backendCachedWithCount<BoardJobItem[]>(`/jobs${query ? `?${query}` : ""}`, boardCache);
    return { query, data, count };
  } catch {
    return undefined;
  }
}

function boardPage(pageValue: string | undefined): number {
  const page = pageParam(pageValue);
  if (page === null) notFound();
  return page;
}

export async function boardMetadata(pageValue: string | undefined): Promise<Metadata> {
  const page = boardPage(pageValue);
  const result = await boardJobs(page);
  if (result && page > Math.max(1, Math.ceil(result.count / 50))) notFound();
  const path = page > 1 ? `/jobs?page=${page}` : "/jobs";
  const title =
    page > 1
      ? `Remote Jobs Worldwide, Page ${page} | Remote Worldwide`
      : `Remote Jobs Worldwide${result ? `: ${result.count.toLocaleString("en-US")} Open Roles` : ""} | Remote Worldwide`;
  return {
    title: { absolute: title },
    description: DESCRIPTION,
    alternates: { canonical: path },
    ...(!result ? { robots: { index: false, follow: true } } : {}),
    openGraph: { type: "website", url: absoluteUrl(path), title, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
    twitter: { card: "summary_large_image", title, description: DESCRIPTION, images: [absoluteUrl("/api/og/job")] },
  };
}

export async function BoardPage({ pageValue }: { pageValue: string | undefined }) {
  const page = boardPage(pageValue);
  const [{ data: filters }, initialJobs] = await Promise.all([getFilters(), boardJobs(page)]);
  if (initialJobs && page > Math.max(1, Math.ceil(initialJobs.count / 50))) notFound();
  return (
    <main className="p-3 md:p-6 w-full max-w-[1560px] m-auto min-h-screen">
      <h1 className="text-2xl md:text-3xl font-bold text-center">
        <Suspense fallback="Remote jobs worldwide">
          <BoardHeading />
        </Suspense>
        {page > 1 ? `, page ${page}` : ""}
      </h1>
      <br />
      <Suspense>
        <FilterProvider filterData={filters}>
          <Client showAds initialJobs={initialJobs} />
        </FilterProvider>
      </Suspense>
    </main>
  );
}
