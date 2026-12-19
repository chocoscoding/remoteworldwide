"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";

export type Listing = { slug: string; title: string; company?: { name: string } };

type Props = {
  jobs: Listing[];
  value: string;
  onChange: (value: string) => void;
  compare?: boolean;
  disabled?: boolean;
};

export default function ListingSelect({ jobs, value, onChange, compare, disabled }: Props) {
  const label = compare ? "Add a job to compare" : "Select a job";
  const placeholder = jobs.length === 0 ? "No jobs available" : compare ? "Add another job (optional)" : "Select a job";
  return (
    <Select.Root value={value} onValueChange={onChange} disabled={disabled || !jobs.length}>
      <Select.Trigger
        aria-label={label}
        className="group mt-2 flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-primary/20 bg-white px-3 py-2 text-left text-sm font-semibold text-primary transition-colors hover:border-primary/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[state=open]:border-primary disabled:opacity-60 [&>span]:min-w-0"
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon asChild>
          <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[100] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-primary/25 bg-white text-primary shadow-[0_6px_24px_#2223251a]"
        >
          <Select.Viewport className="p-1.5" style={{ maxHeight: "min(19rem, var(--radix-select-content-available-height))" }}>
            {jobs.map((job) => (
              <Select.Item
                key={job.slug}
                value={job.slug}
                textValue={job.title + " " + (job.company?.name ?? "")}
                className="relative flex w-full cursor-pointer select-none items-center rounded-lg py-2 pl-2.5 pr-7 text-left outline-none data-[state=checked]:bg-primary2 data-[highlighted]:bg-[#eeeee6] data-[highlighted]:ring-1 data-[highlighted]:ring-inset data-[highlighted]:ring-primary/10"
              >
                <Select.ItemText>
                  <span className="block whitespace-normal break-words text-[13px] font-bold leading-snug [overflow-wrap:anywhere]">
                    {job.title}
                  </span>
                  {job.company?.name && (
                    <span className="mt-0.5 block whitespace-normal text-xs font-medium text-primary/65 [overflow-wrap:anywhere]">
                      {job.company.name}
                    </span>
                  )}
                </Select.ItemText>
                <Select.ItemIndicator className="absolute right-2 text-[#295b43]">
                  <Check size={16} strokeWidth={2.5} aria-hidden />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
