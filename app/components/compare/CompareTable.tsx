import type { FC } from "react";
import { BrandMark } from "./BrandMark";
import Link from "next/link";
import { CalendarCheck, Sparkle } from "lucide-react";
import { cn } from "@/lib/utils";
import CheckChip from "@/app/components/marketing/CheckChip";
import { ToolCta } from "@/app/components/tools/ToolCta";
import { FEATURES, RWW_CELLS, RWW_MONTHLY, RWW_NAME, comparePath, type Cell, type Rival } from "@/app/lib/compare/rivals";

// The /compare pages' shared parts: the feature-by-feature table on a rival's page, the hub's
// at-a-glance table, the "Checked on" line and the closing ask. Remote Worldwide's column is the
// recommended one, so it is tinted lime and ruled 1px ink from the top of the table to the bottom,
// the way the pricing page's comparison draws its recommended plan (PlanComparison.tsx).

/** The recommended column: every cell in it draws a 1px rule down each side, reaching 1px up over the hairline above. */
const FEATURED = cn(
  "relative bg-secondary/[0.14]",
  "before:pointer-events-none before:absolute before:-top-px before:bottom-0 before:left-0 before:w-px before:bg-primary",
  "after:pointer-events-none after:absolute after:-top-px after:bottom-0 after:right-0 after:w-px after:bg-primary",
);

/** A hairline above every cell in the row (the table is border-separate, so each cell carries its own). */
const RULED = "[&>*]:border-t [&>*]:border-primary/[0.08]";

/** A tick for "has it", a dash for "not found"; nothing for a plain text cell (the price). */
const Mark: FC<{ has?: boolean }> = ({ has }) => {
  if (has === undefined) return null;
  if (has) return <CheckChip size="sm" label="Yes." className="mt-0.5" />;
  return (
    <span className="mt-0.5 grid h-[18px] w-[18px] flex-none place-content-center text-base font-bold leading-none text-primary/35">
      <span aria-hidden>-</span>
      <span className="sr-only">No.</span>
    </span>
  );
};

const CellBody: FC<{ cell: Cell }> = ({ cell }) => (
  <span className="flex items-start gap-2.5 text-left">
    <Mark has={cell.has} />
    <span className={cn("text-sm leading-relaxed", cell.has === false ? "text-primary/60" : "text-primary/85")}>{cell.text}</span>
  </span>
);

/**
 * Remote Worldwide against one rival, row by row. A table from md up; on a phone each feature is a
 * small block with our answer first (outlined in ink, as the column is) and theirs under it, since
 * two columns of sentences at phone width read badly.
 */
export const CompareTable: FC<{ rival: Rival }> = ({ rival }) => (
  <>
    <div className="hidden overflow-hidden rounded-[20px] border border-primary/10 bg-white md:block">
      <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
        <caption className="sr-only">
          {RWW_NAME} and {rival.name}, feature by feature
        </caption>
        <colgroup>
          <col className="w-[22%]" />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="border-b border-primary/10 bg-primary2 py-5 pl-6 pr-4 text-left text-sm font-semibold">
              Feature
            </th>
            <th scope="col" className={cn(FEATURED, "border-b border-primary/10 bg-secondary px-5 py-5 text-left text-base font-bold")}>
              <span className="flex items-center gap-2"><BrandMark /> {RWW_NAME}</span>
            </th>
            <th scope="col" className="border-b border-primary/10 bg-primary2 px-5 py-5 text-left text-base font-bold">
              <span className="flex items-center gap-2"><BrandMark rival={rival} /> {rival.name}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {FEATURES.map((feature, i) => (
            <tr key={feature.key} className={i > 0 ? RULED : undefined}>
              <th scope="row" className="py-5 pl-6 pr-4 text-left align-top font-semibold text-primary">
                {feature.label}
              </th>
              <td className={cn(FEATURED, "px-5 py-5 align-top")}>
                <CellBody cell={RWW_CELLS[feature.key]} />
              </td>
              <td className="px-5 py-5 align-top">
                <CellBody cell={rival.cells[feature.key]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <ul className="overflow-hidden rounded-[20px] border border-primary/10 bg-white md:hidden" aria-label={`${RWW_NAME} and ${rival.name}, feature by feature`}>
      {FEATURES.map((feature) => (
        <li key={feature.key} className="border-t border-primary/10 px-4 py-5 first:border-t-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary/65">{feature.label}</p>
          <div className="mt-3 grid gap-2.5">
            <div className="rounded-xl border border-primary bg-secondary/[0.14] p-3.5">
              <p className="mb-2 flex items-center gap-2 text-xs font-bold"><BrandMark size={18} /> {RWW_NAME}</p>
              <CellBody cell={RWW_CELLS[feature.key]} />
            </div>
            <div className="rounded-xl border border-primary/10 p-3.5">
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-primary/65"><BrandMark rival={rival} size={18} /> {rival.name}</p>
              <CellBody cell={rival.cells[feature.key]} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  </>
);

const LABEL = "sticky left-0 z-10 bg-white pl-4 pr-3 text-left align-middle sm:pl-5 sm:pr-4 md:pl-6";
const MATRIX_ROWS = FEATURES.filter((feature) => feature.matrix);

/**
 * The hub's table: every rival at once, ticks and dashes only, with the monthly price on top. Each
 * rival's name links to its page, where the cell's words are. On a phone it scrolls inside its own
 * box with the feature names pinned, as the pricing table does.
 */
export const CompareMatrix: FC<{ rivals: Rival[] }> = ({ rivals }) => (
  <div className="overflow-hidden rounded-[20px] border border-primary/10 bg-white">
    <div className="relative overflow-x-auto">
      {/* Fixed layout so every product column gets the same width, whatever its name's length. */}
      <table className="w-full table-fixed border-separate border-spacing-0 text-sm" style={{ minWidth: 140 + (rivals.length + 1) * 100 }}>
        <caption className="sr-only">{RWW_NAME} and the alternatives at a glance</caption>
        <colgroup>
          <col className="w-[140px] sm:w-[200px] md:w-[26%]" />
          <col />
          {rivals.map((rival) => (
            <col key={rival.slug} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className={cn(LABEL, "border-b border-primary/10 bg-primary2 py-5 text-sm font-semibold")}>
              Feature
            </th>
            <th scope="col" className={cn(FEATURED, "border-b border-primary/10 bg-secondary px-3 py-5 text-center text-sm font-bold")}>
              <span className="flex flex-col items-center gap-2"><BrandMark /> {RWW_NAME}</span>
            </th>
            {rivals.map((rival) => (
              <th key={rival.slug} scope="col" className="border-b border-primary/10 bg-primary2 px-3 py-5 text-center text-sm font-bold">
                <Link href={comparePath(rival)} className="flex flex-col items-center gap-2 underline decoration-primary/25 decoration-2 underline-offset-4 hover:decoration-primary">
                  <BrandMark rival={rival} />
                  {rival.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={cn(LABEL, "py-4 font-medium")}>
              Paid plan, billed monthly
            </th>
            <td className={cn(FEATURED, "px-3 py-4 text-center font-semibold tabular-nums")}>{RWW_MONTHLY}</td>
            {rivals.map((rival) => (
              <td key={rival.slug} className="px-3 py-4 text-center font-semibold tabular-nums">
                {rival.monthly}
              </td>
            ))}
          </tr>
          {MATRIX_ROWS.map((feature) => (
            <tr key={feature.key} className={RULED}>
              <th scope="row" className={cn(LABEL, "py-4 font-medium")}>
                {feature.label}
              </th>
              <td className={cn(FEATURED, "px-3 py-4 text-center align-middle")}>
                <span className="inline-flex">
                  <Mark has={RWW_CELLS[feature.key].has} />
                </span>
              </td>
              {rivals.map((rival) => (
                <td key={rival.slug} className="px-3 py-4 text-center align-middle">
                  <span className="inline-flex">
                    <Mark has={rival.cells[feature.key].has} />
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

/** "Checked on 9 December 2026", with where the facts came from. */
export const CheckedOn: FC<{ date: string; source: string; prefix?: string; className?: string }> = ({
  date,
  source,
  prefix = "Checked on",
  className,
}) => (
  <p className={cn("inline-flex items-start gap-2 text-left text-xs font-medium text-primary/65", className)}>
    <CalendarCheck className="mt-px h-4 w-4 flex-none" aria-hidden />
    <span>
      <span className="font-bold text-primary">
        {prefix} {date}.
      </span>{" "}
      {source}
    </span>
  </p>
);

/** The closing ask on every /compare page: start free, on the dark band the tool pages end with. */
export const CompareCtaBand: FC<{ heading: string }> = ({ heading }) => (
  <section className="mx-auto max-w-[1200px] px-4 py-24 md:py-28" aria-label="Get started">
    <div className="relative overflow-hidden rounded-[28px] bg-primary px-5 py-14 text-center text-white sm:px-6 md:px-12 md:py-20">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(225,240,115,0.12)_1px,transparent_1px)] bg-[length:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        aria-hidden
      />
      <Sparkle className="absolute left-8 top-8 hidden h-10 w-10 fill-secondary text-secondary md:block" aria-hidden />
      <Sparkle className="absolute bottom-10 right-10 hidden h-6 w-6 fill-secondary text-secondary md:block" aria-hidden />
      <div className="relative">
        <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-5xl">{heading}</h2>
        <p className="mx-auto mt-4 max-w-[520px] text-white/75">
          Start on Free, no card needed. The job board is open to everyone, and you can upgrade when your search picks up.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <ToolCta href="/dashboard" openLabel="Open your dashboard" look="lime">
            Create a free account
          </ToolCta>
          <Link
            href="/pricing"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-white/80 underline decoration-white/30 decoration-2 underline-offset-4 hover:text-white hover:decoration-secondary">
            See pricing first
          </Link>
        </div>
      </div>
    </div>
  </section>
);
