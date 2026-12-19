"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

// Keep one set of links in the HTML. Larger screens always show the full column.
export default function FooterGroup({ heading, children }: { heading: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <nav aria-label={heading} className="border-b border-white/10 last:border-b-0 sm:border-0">
      <h2>
        <span className="hidden text-xs font-bold uppercase tracking-[0.14em] text-secondary sm:block">{heading}</span>
        <button
          type="button"
          aria-controls={id}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-between text-left font-semibold focus-visible:outline-secondary sm:hidden">
          {heading}
          <ChevronDown className={open ? "size-4 rotate-180 text-secondary" : "size-4"} aria-hidden />
        </button>
      </h2>
      <div id={id} className={open ? "pb-5 sm:pb-0" : "hidden sm:block"}>
        {children}
      </div>
    </nav>
  );
}
