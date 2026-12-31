"use client";

import { useState, type FC, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type View = { key: string; label: string; node: ReactNode; explain?: string };

/** Several lists in the space of one: press a name to see it. Keeps a screen the same length however many lists it has. */
const Views: FC<{ label: string; views: View[]; className?: string }> = ({ label, views, className }) => {
  const [key, setKey] = useState(views[0]?.key);
  const current = views.find((v) => v.key === key) ?? views[0];
  if (!current) return null;
  return (
    <div className={className}>
      <div aria-label={label} className="mb-3 flex flex-wrap gap-1" role="group">
        {views.map((v) => (
          <button
            aria-pressed={v === current}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1 text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-black",
              v === current ? "border-[#222325] bg-[#222325] text-white" : "border-transparent text-gray-600 hover:border-gray-300 hover:text-black",
            )}
            data-explain={v.explain}
            key={v.key}
            onClick={() => setKey(v.key)}
            type="button">
            {v.label}
          </button>
        ))}
      </div>
      <div key={current.key}>{current.node}</div>
    </div>
  );
};

export default Views;
