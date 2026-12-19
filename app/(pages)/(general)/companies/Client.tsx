"use client";
import { useFeatureAccess } from "@/app/lib/settings/useFeatureAccess";

import { FC, useEffect, useRef, useState } from "react";
import CompanyNav from "@/app/components/main/CompanyNav";
import Link from "next/link";
import { Search } from "lucide-react";
import CompanyTile from "@/app/components/main/CompanyTile";
import { CompanyList } from "@/types/main";
import CompaniesSkeleton from "@/app/components/skeleton/CompaniesSkeleton";
import PaginationControlNew from "@/app/components/main/PaginationControlNew";

const CompaniesList: FC<{ initialData: CompanyList[]; totalCompanies: number; forCompany?: boolean }> = ({
  initialData,
  totalCompanies: props_totalCompanies,
  forCompany = false,
}) => {
  const companiesPerPage = 50;
  const [totalCompanies, setTotalCompanies] = useState(props_totalCompanies);
  const totalPages = Math.ceil(totalCompanies / companiesPerPage);
  const [companies, setCompanies] = useState<CompanyList[]>(initialData);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const {paid}=useFeatureAccess();
  const [minimum, setMinimum] = useState("");
  const [letter, setLetter] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const hasRequested = useRef(false);
  const [searchParam, setSearchParam] = useState<string>("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Handlers for pagination buttons
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };
  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage((prevPage) => prevPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prevPage) => prevPage + 1);
    }
  };

  useEffect(() => {
    if (!hasRequested.current && initialData.length && currentPage === 1 && !minimum && !searchParam && !letter && !onlyOpen) return;
    const controller = new AbortController();
    const fetchTimeout = setTimeout(async () => {
      hasRequested.current = true;
      try {
        setIsLoading(true);
        setFailed(false);
        const response = await fetch(
          `/api/companies?page=${currentPage}&find=${encodeURIComponent(searchParam)}&minHiringScore=${minimum}&letter=${encodeURIComponent(letter)}&open=${onlyOpen ? 1 : 0}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error("Failed to fetch companies");
        }
        const companies = await response.json();
        if (controller.signal.aborted) return;
        setCompanies(companies.data);
        setTotalCompanies(companies.count);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error fetching companies:", error);
          setFailed(true);
          setCompanies([]);
          setTotalCompanies(0);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 350);
    return () => {
      controller.abort();
      clearTimeout(fetchTimeout);
    };
  }, [initialData.length, searchParam, minimum, currentPage, letter, onlyOpen, retry]);

  // Display range for jobs on the current page
  const startCompanyIndex = (currentPage - 1) * companiesPerPage;
  const endCompnayIndex = startCompanyIndex + companiesPerPage;
  if (!forCompany)
    return (
      <main className="rw-public py-12 md:py-16 min-h-screen">
        <div className="rw-wrap">
          <p className="text-sm font-semibold mb-4">
            <Link href="/jobs">Jobs</Link> / Companies
          </p>
          <h1 className="!text-4xl md:!text-5xl">Companies hiring remotely</h1>
          <p className="mt-4">Explore employers from A to Z, their open roles and their hiring scores.</p>
          <CompanyNav />
          <div className="rw-feed">
            <div className="min-w-0">
              <section className="rw-directory">
                <div className="flex flex-wrap gap-3 items-center p-4 text-sm font-semibold">
                  <label className="flex min-w-0 grow items-center rounded-xl border px-3 gap-2">
                    <Search size={16} />
                    <input
                      type="search"
                      aria-label="Search companies"
                      value={searchParam}
                      placeholder="Search companies"
                      className="min-w-0 w-full h-11"
                      onChange={(e) => {
                        setSearchParam(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                  </label>
                  {paid?<label>Minimum hiring score{" "}
                    <select
                      className="py-2"
                      value={minimum}
                      onChange={(e) => {
                        setMinimum(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="">Any</option>
                      {Array.from({ length: 100 }, (_, i) => (
                        <option key={i} value={100 - i}>
                          {100 - i}+
                        </option>
                      ))}
                    </select>
                  </label>:<a className="text-sm underline" href="/pricing">Hiring score filter · Basic</a>}
                  <label>
                    <input
                      type="checkbox"
                      checked={onlyOpen}
                      onChange={(e) => {
                        setOnlyOpen(e.target.checked);
                        setCurrentPage(1);
                      }}
                    />{" "}
                    Only with open roles
                  </label>
                </div>
                <div className="rw-alpha">
                  {["All", ..."#ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((v) => (
                    <button
                      key={v}
                      aria-pressed={(letter || "All") === v}
                      onClick={() => {
                        setCurrentPage(1);
                        setLetter(v === "All" ? "" : v);
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                {isLoading ? (
                  <p role="status" className="p-6">
                    Loading companies…
                  </p>
                ) : failed ? (
                  <button className="p-6 underline" onClick={() => setRetry((n) => n + 1)}>
                    Could not load companies. Retry
                  </button>
                ) : companies.length ? (
                  companies.map((c) => <CompanyTile companyData={c} key={c.slug} />)
                ) : (
                  <p className="p-6">No companies match these filters.</p>
                )}
              </section>
              {totalPages > 1 && (
                <PaginationControlNew
                  onPageChange={handlePageChange}
                  handlePrevious={handlePrevious}
                  handleNext={handleNext}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  dataTotal={totalCompanies}
                  startIndex={startCompanyIndex}
                  endIndex={Math.min(totalCompanies, endCompnayIndex)}
                  scrollToTop
                />
              )}
            </div>
            <aside>
              <div className="rw-box">
                <small>Company Hiring Score</small>
                <p>All companies start at 100. RemoteWorldwide staff review hiring evidence before adjusting a score.</p>
                <ul className="grid gap-3 py-4 text-sm font-bold">
                  {["80 to 100", "50 to 79", "1 to 49"].map((label, i) => (
                    <li key={label} className="flex gap-3 items-center">
                      <span className={"size-5 rounded-full " + ["bg-emerald-700", "bg-yellow-300", "bg-red-700"][i]} />
                      {label}
                    </li>
                  ))}
                </ul>
                <p className="text-sm">Open a company and choose Watch score to receive updates.</p>
              </div>
            </aside>
          </div>
        </div>
      </main>
    );
  return (
    <div className="p-2 w-full max-w-[1400px] m-auto mt-5 lg:mt-10 min-h-screen">
      {/* search */}

      {/* section */}
      {/* |- list */}
      {/* |- filter that is fixed on scroll */}

      <section className="w-full md:px-1 flex gap-12 relative">
        <section className="w-full m-auto px-2 lg:px-0">
          <div className="flex justify-between flex-wrap-reverse items-center">
            <h1 className="md:text-2xl mb-2 flex-shrink-0">
              <span className="font-bold text-primary">Companies</span>{" "}
              <span className="font-extralight text-gray-400 italic text-sm md:text-lg">{`(A-Z)`}</span>
            </h1>

            <div className="flex border border-black rounded-md items-center w-full sm:w-[300px] bg-white overflow-hidden gap-2 flex-shrink-0 mb-3">
              <input
                placeholder={`search company`}
                className={`h-10 px-1 flex-1 bg-transparent outline-none`}
                value={searchParam}
                onChange={(e) => {
                  setCurrentPage(1);
                  setSearchParam(e.target.value);
                }}
              />
              <button className={`h-10 aspect-square bg-primary text-white flex items-center justify-center flex-shrink-0`}>
                <Search />
              </button>
            </div>
          </div>
          {paid?<label className="mb-4 flex items-center gap-2 text-sm">Minimum hiring score
            <select
              className="rounded-md border border-black bg-white px-3 py-2"
              value={minimum}
              onChange={(e) => {
                setCurrentPage(1);
                setMinimum(e.target.value);
              }}
            >
              <option value="">Any score</option>
              {Array.from({ length: 100 }, (_, i) => (
                <option value={100 - i} key={i}>
                  {100 - i}
                  {i ? "+" : ""}
                </option>
              ))}
            </select>
          </label>:<a className="text-sm underline" href="/pricing">Hiring score filter · Basic</a>}
          <hr className="mb-5" />

          {isLoading ? (
            <div className="min-h-screen flex flex-col items-center w-full">
              <CompaniesSkeleton amount={15} />
            </div>
          ) : null}
          {companies.length === 0 && (
            <div className="h-[60vh] grid place-items-center">
              <div className="text-center text-gray-500">No companies found.</div>
            </div>
          )}
          {isLoading ? null : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {companies.map((company, index) => (
                <CompanyTile forCompany={forCompany} companyData={company} key={index} />
              ))}
            </div>
          )}

          {/* pagination */}
          <PaginationControlNew
            onPageChange={handlePageChange}
            handlePrevious={handlePrevious}
            handleNext={handleNext}
            currentPage={currentPage}
            totalPages={totalPages}
            dataTotal={totalCompanies}
            startIndex={startCompanyIndex}
            endIndex={endCompnayIndex}
            scrollToTop
          />
        </section>
      </section>
      <br />
    </div>
  );
};
export default CompaniesList;
