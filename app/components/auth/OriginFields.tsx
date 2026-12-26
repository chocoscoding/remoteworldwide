"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { countries } from "@/app/lib/jobs/locationChoice";
import { HEARD_FROM, HEARD_FROM_OTHER_MAX, type HeardFrom } from "@/app/lib/tracking/journey";
import { AuthFieldError, authField, brutalistInput, brutalistInputInvalid } from "./authStyles";

// The two questions about where someone is from and how they found us (app/lib/tracking/journey.ts):
// on the sign-up form, and in the pop-up that asks everyone signed in without a country.

const selectClass = cn(brutalistInput, "w-full cursor-pointer appearance-none px-3 pr-9 text-sm");

/** A native select, so typing a letter jumps to a country and phones get their own picker. */
const Chevron = () => <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" strokeWidth={3} />;

const GEO_KEY = "rww:geo-country";

/** The country this visitor's IP points to, as a first pick (app/api/geo). Asked once a tab. */
export function useCountryGuess(): string | null {
  const [guess, setGuess] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    try {
      const kept = sessionStorage.getItem(GEO_KEY);
      if (kept !== null) {
        setGuess(kept || null);
        return;
      }
    } catch {
      /* Storage can be disabled. */
    }
    fetch("/api/geo", { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { country?: string | null } | null) => {
        const code = body?.country && countries.some(([id]) => id === body.country) ? body.country : null;
        try {
          sessionStorage.setItem(GEO_KEY, code ?? "");
        } catch {
          /* fine */
        }
        if (!cancelled) setGuess(code);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  return guess;
}

/** A country's flag (public/flags, from country-flag-icons, MIT). Decorative: the name is beside it. */
const Flag = ({ code, className }: { code: string; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img alt="" aria-hidden className={cn("h-3.5 w-[21px] flex-none rounded-[2px] object-cover outline outline-1 -outline-offset-1 outline-black/15", className)} decoding="async" height={14} loading="lazy" src={`/flags/${code}.svg`} width={21} />
);

const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * The country picker (owner, 2026-12-26: "custom dropdown and countries icon"): a button like the
 * other fields that opens a searchable list with each country's flag. Type to filter, arrow keys to
 * move, Enter to pick, Escape to close.
 *
 * The list is drawn inside the field, not portalled: in the sign-up dialog and the country pop-up
 * a portalled list sat outside the dialog, whose focus trap (a different copy of Radix's focus scope
 * from the popover's) pulled focus straight back, so the search box never took a key.
 */
export function CountryField({
  id,
  value,
  onChange,
  error,
  label = "Country you are from",
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  error?: string | null;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const name = countries.find(([code]) => code === value)?.[1] ?? "";
  const matches = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return countries;
    const starts = countries.filter(([code, n]) => fold(n).startsWith(q) || code.toLowerCase() === q);
    const within = countries.filter(([code, n]) => !starts.some(([c]) => c === code) && fold(n).includes(q));
    return [...starts, ...within];
  }, [query]);

  const close = (refocus: boolean) => {
    setOpen(false);
    setQuery("");
    if (refocus) trigger.current?.focus();
  };

  // Open: the search box takes the keys, the list starts on the current country and shows whole.
  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const at = Math.max(0, countries.findIndex(([code]) => code === value));
    setActive(at);
    requestAnimationFrame(() => {
      list.current?.querySelector<HTMLElement>(`[data-index="${at}"]`)?.scrollIntoView({ block: "center" });
      root.current?.querySelector<HTMLElement>("[data-country-menu]")?.scrollIntoView({ block: "nearest" });
    });
    // A press anywhere else closes it.
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Typing starts on the first match.
  useEffect(() => {
    if (!open || !query) return;
    setActive(0);
    list.current?.scrollTo({ top: 0 });
  }, [open, query]);

  const pick = (code: string) => {
    onChange(code);
    close(true);
  };
  const move = (to: number) => {
    const next = Math.max(0, Math.min(matches.length - 1, to));
    setActive(next);
    list.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className={authField}>
      <Label className="font-bold" htmlFor={id}>
        {label}
      </Label>
      <div className="relative" ref={root}>
        <button
          aria-controls={open ? `${id}-list` : undefined}
          aria-describedby={error ? `${id}-hint` : undefined}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-invalid={error ? true : undefined}
          className={cn(brutalistInput, "relative flex w-full items-center gap-2.5 px-3 pr-9 text-left text-sm", error && brutalistInputInvalid, open && "shadow-[3px_3px_0_0_#e1f073]")}
          id={id}
          onClick={() => (open ? close(false) : setOpen(true))}
          onKeyDown={(event) => {
            if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              setOpen(true);
            }
          }}
          ref={trigger}
          type="button">
          {value ? <Flag code={value} /> : null}
          <span className={cn("min-w-0 flex-1 truncate", !value && "text-gray-500")}>{name || "Choose your country"}</span>
          <ChevronDown aria-hidden className={cn("pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 transition-transform", open && "rotate-180")} strokeWidth={3} />
        </button>
        {open ? (
          <div
            className="absolute top-full left-0 z-30 mt-1.5 w-full min-w-[240px] overflow-hidden rounded-md border-2 border-black bg-white text-primary shadow-[3px_3px_0_0_#000]"
            data-country-menu="">
            <div className="flex items-center gap-2 border-b-2 border-black px-3">
              <Search aria-hidden className="size-4 flex-none text-gray-500" strokeWidth={2.5} />
              <input
                aria-activedescendant={matches[active] ? `${id}-opt-${matches[active][0]}` : undefined}
                aria-autocomplete="list"
                aria-controls={`${id}-list`}
                aria-expanded
                aria-label="Search countries"
                autoComplete="off"
                className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    move(active + 1);
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    move(active - 1);
                  } else if (event.key === "Enter") {
                    event.preventDefault();
                    if (matches[active]) pick(matches[active][0]);
                  } else if (event.key === "Escape") {
                    // Closes the list, not the dialog around it.
                    event.preventDefault();
                    event.stopPropagation();
                    close(true);
                  } else if (event.key === "Tab") {
                    close(false);
                  }
                }}
                placeholder="Search countries"
                ref={search}
                role="combobox"
                value={query}
              />
            </div>
            <ul className="max-h-[min(264px,40dvh)] overflow-y-auto overscroll-contain py-1 [scrollbar-width:thin]" id={`${id}-list`} ref={list} role="listbox">
              {matches.length ? (
                matches.map(([code, countryName], index) => (
                  <li
                    aria-selected={code === value}
                    className={cn("flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm", index === active && "bg-[#e1f073]/60", code === value && "font-bold")}
                    data-index={index}
                    id={`${id}-opt-${code}`}
                    key={code}
                    onClick={() => pick(code)}
                    onMouseMove={() => index !== active && setActive(index)}
                    role="option">
                    <Flag code={code} />
                    <span className="min-w-0 flex-1 truncate">{countryName}</span>
                    {code === value ? <Check aria-hidden className="size-4 flex-none" strokeWidth={3} /> : null}
                  </li>
                ))
              ) : (
                <li className="px-3 py-3 text-gray-500 text-sm">No country matches that.</li>
              )}
            </ul>
          </div>
        ) : null}
      </div>
      <AuthFieldError id={`${id}-hint`} message={error ?? null} />
    </div>
  );
}

export function HeardFromField({
  id,
  value,
  other,
  onChange,
  onOtherChange,
  error,
}: {
  id: string;
  value: HeardFrom | "";
  other: string;
  onChange: (value: HeardFrom) => void;
  onOtherChange: (text: string) => void;
  error?: string | null;
}) {
  return (
    <div className={authField}>
      <Label className="font-bold" htmlFor={id}>
        Where did you hear about us?
      </Label>
      <div className="relative">
      <select
        aria-describedby={error ? `${id}-hint` : undefined}
        aria-invalid={error ? true : undefined}
        className={cn(selectClass, !value && "text-gray-500", error && brutalistInputInvalid)}
        id={id}
        onChange={(event) => onChange(event.target.value as HeardFrom)}
        required
        value={value}>
        <option disabled value="">
          Choose one
        </option>
        {HEARD_FROM.map(([key, label]) => (
          <option key={key} value={key} className="text-primary">
            {label}
          </option>
        ))}
      </select>
      <Chevron />
      </div>
      {value === "other" && (
        <Input
          aria-label="Where you heard about us"
          autoFocus
          className={brutalistInput}
          id={`${id}-other`}
          maxLength={HEARD_FROM_OTHER_MAX}
          onChange={(event) => onOtherChange(event.target.value)}
          placeholder="Tell us where"
          required
          value={other}
        />
      )}
      <AuthFieldError id={`${id}-hint`} message={error ?? null} />
    </div>
  );
}
