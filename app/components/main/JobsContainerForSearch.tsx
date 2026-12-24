"use client";
import { useEffect, useRef, useTransition } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import JobTile from "./JobTileV2";
import { AlertCircle } from "lucide-react";
import JobTileSkeletonList from "./JobTileSkeletonList";
import { JobTileType } from "@/types/main";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import PaginationControlNew from "./PaginationControlNew";
import { cn } from "@/lib/utils";

/** The page the server already rendered: its query string and what GET /api/jobs would answer for it. */
export type InitialJobs = { query: string; data: JobTileType[]; count: number };

function pageNumber(params: URLSearchParams) {
  const page = Number(params.get("page") ?? 1);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** `jobBasePath`: where a tile opens its job (see JobTileV2). */
const JobsContainerForSearch = ({
  initial,
  jobBasePath,
}: {
  initial?: InitialJobs;
  jobBasePath?: string;
}) => {
  const jobsPerPage = 50;
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const router = useRouter();
  const pathname = usePathname();
  const currentPage = pageNumber(searchParams);
  const [navigating, startNavigation] = useTransition();
  const list = useRef<HTMLDivElement>(null);

  // Server navigations supply the new page. Native history filter changes may still need a client fetch.
  const serverPage = initial?.query === query ? initial : undefined;
  const { data, error } = useQuery<InitialJobs>({
    queryKey: ["job-board-results", query],
    initialData: serverPage,
    enabled: !serverPage,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      // Debounce rapid filter edits without delaying server-rendered page changes.
      await new Promise((resolve) => setTimeout(resolve, 150));
      signal.throwIfAborted();
      const response = await fetch(`/api/jobs?${query}`, { signal });
      if (!response.ok) throw new Error("The job list could not load. Check your filters and try again.");
      const { data, count } = await response.json();
      return { query, data, count };
    },
  });
  const result = serverPage ?? data;
  const totalJobs = result?.count ?? 0;
  const totalPages = Math.ceil(totalJobs / jobsPerPage);
  const loading = result?.query !== query;
  const changingPage = loading && (!result || pageNumber(new URLSearchParams(result.query)) !== currentPage);

  // The server writes the count into /jobs' title once ("…: 1,477 Open Roles", page.tsx). Filters
  // change in the browser without a server render, so the number follows the list here. Titles
  // without a count (page 2+, archived, the dashboard board) have nothing to match and stay as is.
  const loadedCount = loading ? undefined : result?.count;
  useEffect(() => {
    if (loadedCount === undefined) return;
    const title = document.title.replace(/: [\d,]+ Open Roles/, `: ${loadedCount.toLocaleString("en-US")} Open Roles`);
    if (title !== document.title) document.title = title;
  }, [loadedCount, query]);

  /** The same list at another page, as a link a crawler or a new tab can follow. Page 1 has no `?page`. */
  const hrefForPage = (page: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (page > 1) next.set("page", `${page}`);
    else next.delete("page");
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  const handlePageChange = (page: number) => {
    if (page === currentPage || page < 1 || page > totalPages || navigating) return;
    list.current?.focus({ preventScroll: true });
    list.current?.scrollIntoView({ block: "start", behavior: "instant" });
    startNavigation(() => router.replace(hrefForPage(page), { scroll: false }));
  };

  // Display range for jobs on the current page
  const startJobIndex = (currentPage - 1) * jobsPerPage;
  const endJobIndex = startJobIndex + jobsPerPage;

  if (navigating || (changingPage && !error)) {
    return (
      <div ref={list} tabIndex={-1} className="scroll-mt-24 outline-none" aria-busy="true" aria-label="Loading jobs" role="status">
        <span className="sr-only">Loading jobs…</span>
        <JobTileSkeletonList amount={10} />
      </div>
    );
  }

  if (error && !serverPage) {
    return (
      <div className="flex flex-col items-center justify-start h-[90%]">
        <AlertCircle className="text-red-500 w-[20vw] md:w-[10vw] h-[20vh] md:h-[10vh] mt-4 mb-2" />
        <p className="text-red-500">{error.message}</p>
      </div>
    );
  }

  if (totalJobs < 1) {
    return (
      <div
        aria-busy={loading}
        className={cn(
          "flex flex-col items-center justify-center h-[50vh] text-center md:h-[90%] transition-opacity duration-150",
          loading && "opacity-40",
        )}>
        <p className="font-bold text-xl mb-2">No matching listings right now</p>
        <p className="">
          Clear a filter or try another search to see more opportunities.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={list}
      tabIndex={-1}
      aria-busy={loading}
      className={cn("relative scroll-mt-24 outline-none transition-opacity duration-150", loading && "pointer-events-none opacity-50")}>
      {result?.data.map((job) => (
        <JobTile {...job} countryCode={searchParams.get("countries") || undefined} jobBasePath={jobBasePath} key={job.id} />
      ))}

      {/* pagination */}
      <PaginationControlNew
        handlePrevious={() => handlePageChange(currentPage - 1)}
        handleNext={() => handlePageChange(currentPage + 1)}
        onPageChange={handlePageChange}
        currentPage={currentPage}
        totalPages={totalPages}
        dataTotal={totalJobs}
        startIndex={startJobIndex}
        endIndex={endJobIndex}
        hrefFor={hrefForPage}
      />
    </div>
  );
};

export default JobsContainerForSearch;
