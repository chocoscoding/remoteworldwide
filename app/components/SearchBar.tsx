"use client";
import { Search, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import React, { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";


type SearchProps = { activeSearch?: boolean; alwaysActive?: boolean; compact?: boolean };

const SearchBar = (props: SearchProps) => {
  const searchParams = useSearchParams();
  const query = props.activeSearch ? searchParams.get("search") ?? "" : "";
  return <SearchForm key={query} {...props} query={query} />;
};

function SearchForm({ query, activeSearch = false, alwaysActive = false, compact = false }: SearchProps & { query: string }) {
  const [searchValue, setSearchValue] = useState(query);
  const searchParams = useSearchParams();
  const { push } = useRouter();
  const pathname = usePathname();
  const isSearchActive = query.trim() !== "";

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());

    params.delete("search");
    if (searchValue) {
      params.append("search", searchValue);
    }
    const targetPath = activeSearch ? pathname : "/jobs";
    push(targetPath + "?" + params.toString());
  };

  const clearSearch = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("search");
    setSearchValue("");
    push(pathname + "?" + params.toString());
  };

  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        alwaysActive && "br-bold br-lime",
        "w-full h-[3.5rem] md:h-[4rem] outline outline-2 outline-black rounded-md bg-white p-1.5 md:p-2 flex transition-shadow duration-150 ease-out focus-within:shadow-[5px_5px_0_0_#e1f073]",
        compact && "h-11 p-1 md:h-[3.25rem] md:p-1.5",
      )}>
      <div className="flex min-w-0 flex-1 items-center gap-4 px-2">
        {searchValue.length <= 0 && <Search className={cn("text-primary hidden md:block", compact && "h-5 w-5")} />}
        <input
          className={cn("h-full w-full outline-none border-none text-sm md:text-xl", compact && "md:text-base")}
          type="text"
          aria-label="Search remote jobs"
          placeholder="Job title or keyword"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-2">
        {isSearchActive && (
          <button type="button" className="text-gray-500 hover:text-gray-800" onClick={clearSearch} aria-label="Clear search">
            <X />
          </button>
        )}
        {!activeSearch ? (
          <Link
            href={`/jobs${searchValue ? `?search=${encodeURIComponent(searchValue)}` : ""}`}
            className="px-4 py-1.5 md:py-0 md:px-7 md:w-auto w-fit h-auto md:h-full text-white bg-primary rounded-md br-shadow-press br-lime flex items-center justify-center gap-3">
            <InnerContent />
          </Link>
        ) : (
          <button
            className={cn(
              "px-4 py-1.5 md:py-0 md:px-7 md:w-auto w-fit h-auto md:h-full text-white bg-primary rounded-md br-shadow-press br-lime flex items-center justify-center gap-3",
              compact && "!px-3 py-1 md:!px-5",
            )}
            type="submit">
            <InnerContent />
          </button>
        )}
      </div>
    </form>
  );
}

export default SearchBar;

const InnerContent: React.FC = () => (
  <>
    <span className="hidden md:block">Search</span>
    <span className="md:hidden block">
      <Search className="md:w-auto w-4" aria-hidden="true" />
      <span className="sr-only">Search</span>
    </span>
  </>
);
