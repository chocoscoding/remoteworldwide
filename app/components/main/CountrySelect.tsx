"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, MapPin, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { countries, countryName } from "@/app/lib/jobs/locationChoice";
import { setCountry } from "@/app/lib/jobs/countryPreference";

const aliases: Record<string, string> = {
  US: "USA United States of America",
  GB: "UK Great Britain England Scotland Wales Northern Ireland",
  AE: "UAE",
  CI: "Ivory Coast",
  TR: "Türkiye",
  CZ: "Czech Republic",
  KR: "Republic of Korea",
  CD: "DRC",
  NL: "Holland",
  VN: "Viet Nam",
  "": "Worldwide Global All locations",
};

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const options = [["", "Anywhere in the world"], ...countries].map(([code, name]) => ({
  code,
  name,
  search: normalize(name + " " + (aliases[code] ?? "")),
}));

function matches(query: string) {
  const term = normalize(query);
  if (!term) return options;
  const code = term === "uk" ? "GB" : term.toUpperCase();
  const exact = options.find((item) => item.code === code);
  const rest = options.filter((item) => item !== exact && item.search.includes(term));
  return exact ? [exact, ...rest] : rest;
}

type Props = { value: string; open: boolean; onOpenChange: (open: boolean) => void };

export default function CountrySelect({ value, open, onOpenChange }: Props) {
  const listId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rows = matches(query);
  const name = countryName(value);

  function highlight(index: number) {
    setActive(index);
    const list = listRef.current;
    const row = list?.children[index] as HTMLElement | undefined;
    if (!row || !list) return;
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }

  function choose(code: string) {
    setCountry(code);
    onOpenChange(false);
  }
  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (rows[active]) choose(rows[active].code);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (rows.length) highlight((active + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length);
    }
  }

  return (
    <>
      <input type="hidden" name="countries" value={name ? value : ""} />
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="rw-country-trigger"
            aria-label={"Country of residence, " + (name || "Anywhere in the world")}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                onOpenChange(true);
              }
            }}
          >
            <MapPin size={18} aria-hidden />
            <span className="rw-country-prefix">I live in</span>
            <span className="min-w-0 flex-1 truncate text-left">
              {name || (
                <>
                  Anywhere<span className="hidden md:inline"> in the world</span>
                </>
              )}
            </span>
            <ChevronDown size={16} aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose your country"
          sideOffset={7}
          collisionPadding={10}
          className="z-[100] flex w-[min(21rem,calc(100vw-20px))] flex-col overflow-hidden rounded-xl border-primary/25 bg-white p-0 text-primary shadow-[0_6px_24px_#2223251a]"
          style={{ maxHeight: "min(24rem, var(--radix-popover-content-available-height))" }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchRef.current?.focus({ preventScroll: true });
            highlight(
              Math.max(
                0,
                options.findIndex((row) => row.code === value),
              ),
            );
          }}
          onCloseAutoFocus={() => {
            setQuery("");
            setActive(0);
          }}
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-primary/10 px-3">
            <Search className="shrink-0 text-primary/60" size={16} aria-hidden />
            <input
              type="search"
              autoComplete="off"
              spellCheck={false}
              ref={searchRef}
              value={query}
              role="combobox"
              aria-label="Search countries"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={rows[active] ? listId + "-" + active : undefined}
              placeholder="Search by country or code"
              className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm"
              onKeyDown={navigate}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
                if (listRef.current) listRef.current.scrollTop = 0;
              }}
            />
          </div>
          <div
            role="listbox"
            id={listId}
            aria-label="Countries"
            ref={listRef}
            className="relative min-h-0 overflow-y-auto overscroll-contain p-1.5"
          >
            {rows.map(({ name, code }, index) => (
              <div
                role="option"
                key={code}
                id={listId + "-" + index}
                aria-selected={value === code}
                aria-label={name}
                data-active={active === index}
                className="flex min-h-10 cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-bold aria-selected:bg-primary2 data-[active=true]:bg-[#eeeee6] data-[active=true]:ring-1 data-[active=true]:ring-inset data-[active=true]:ring-primary/10"
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse" && active !== index) setActive(index);
                }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(code)}
              >
                <span className="flex-1">{name}</span>
                {code && <span className="text-xs font-medium text-primary/60">{code}</span>}
                <span className="w-4">
                  {value === code && <Check size={16} strokeWidth={2.5} className="text-[#295b43]" aria-hidden />}
                </span>
              </div>
            ))}
          </div>
          {!rows.length && (
            <p role="status" className="px-4 pb-4 text-sm text-primary/70">
              No matching countries. Try a different name or code.
            </p>
          )}
        </PopoverContent>
      </Popover>
    </>
  );
}
