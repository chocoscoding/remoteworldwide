"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import JobTile from "./JobTileV2";
import { AlertCircle } from "lucide-react";
import JobTileSkeleton from "./JobTileSkeleton";
import { JobTileType } from "@/types/main";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import PaginationControlNew from "./PaginationControlNew";
import { cn } from "@/lib/utils";
// import PaginationControl from "./PaginationControl";

/** The page the server already rendered: its query string and what GET /api/jobs would answer for it. */
export type InitialJobs = { query: string; data: JobTileType[]; count: number };

/** `jobBasePath`: where a tile opens its job (see JobTileV2). */
const JobsContainerForSearch = ({
  initial,
  jobBasePath,
}: {
  initial?: InitialJobs;
  jobBasePath?: string;
}) => {
  const jobsPerPage = 50;
  const [totalJobs, setTotalJobs] = useState<number>(initial?.count ?? 0);
  const totalPages = Math.ceil(totalJobs / jobsPerPage);
  const [jobs, setJobs] = useState<JobTileType[]>(initial?.data ?? []);
  // Set until the filters first change, so the list never refetches what the server just sent.
  const served = useRef(initial?.query);
  /** Lists already fetched this visit, by query string. */
  const answers = useRef(
    new Map<string, { data: JobTileType[]; count: number }>(
      initial ? [[initial.query, { data: initial.data, count: initial.count }]] : [],
    ),
  );
  /** True once a list (even an empty one) has been shown, so later loads keep it instead of skeletons. */
  const [hasShown, setHasShown] = useState(!!initial);
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const router = useRouter();
  const pathname = usePathname();

  // Pagination state
  const currentPage = useMemo(() => {
    const page = Number(searchParams.get("page") ?? 1);
    return Number.isInteger(page) && page > 0 ? page : 1;
  }, [searchParams]);

  // Loading and error state
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  // Handlers for pagination buttons
  const handlePrevious = () => {
    if (currentPage > 1) {
      params.delete("page");
      params.append("page", `${currentPage - 1}`);
      router.replace(pathname + "?" + params.toString());
      // setCurrentPage((prevPage) => prevPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      params.delete("page");
      params.append("page", `${currentPage + 1}`);
      router.replace(pathname + "?" + params.toString());
      // setCurrentPage((prevPage) => prevPage + 1);
    }
  };
  /** The same list at another page, as a link a crawler or a new tab can follow. Page 1 has no `?page`. */
  const hrefForPage = (page: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (page > 1) next.set("page", `${page}`);
    else next.delete("page");
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  const handlePageChange = (page: number) => {
    params.delete("page");
    params.append("page", `${page}`);
    router.replace(pathname + "?" + params.toString());
    // setCurrentPage(page);
  };

  useEffect(() => {
    const query = searchParams.toString();
    if (served.current !== undefined && served.current === query) return;
    served.current = undefined;
    // A list seen before shows at once (ticking a box off again, back/forward).
    const known = answers.current.get(query);
    if (known) {
      setTotalJobs(known.count);
      setJobs(known.data);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    // Optimistic: the old list stays on screen (dimmed) while the new one loads, so a click never
    // blanks the page. Skeletons only show when there is nothing yet to keep.
    setLoading(true);
    setError(null);
    const timeout = setTimeout(async () => {
      try {
        const response = await fetch(`/api/jobs?${query}`, {
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(
            "The job list could not load. Check your filters and try again.",
          );
        const result = await response.json();
        if (!controller.signal.aborted) {
          answers.current.set(query, { data: result.data, count: result.count });
          setHasShown(true);
          setTotalJobs(result.count);
          setJobs(result.data);
        }
      } catch (error) {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "The job list could not load.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [searchParams]);
  // Display range for jobs on the current page
  const startJobIndex = (currentPage - 1) * jobsPerPage;
  const endJobIndex = startJobIndex + jobsPerPage;

  if (loading && !hasShown) {
    return (
      <>
        {Array(10)
          .fill(null)
          .map((_, index) => (
            <JobTileSkeleton key={index} />
          ))}
      </>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-start h-[90%]">
        <AlertCircle className="text-red-500 w-[20vw] md:w-[10vw] h-[20vh] md:h-[10vh] mt-4 mb-2" />
        <p className="text-red-500">{error}</p>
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
      aria-busy={loading}
      className={cn("relative transition-opacity duration-150", loading && "pointer-events-none opacity-50")}>
      {jobs.map((job) => (
        <JobTile {...job} jobBasePath={jobBasePath} key={job.id} />
      ))}

      {/* pagination */}
      <PaginationControlNew
        handlePrevious={handlePrevious}
        handleNext={handleNext}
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
