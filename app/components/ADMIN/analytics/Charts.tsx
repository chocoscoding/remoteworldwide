import type { FC, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Small server-rendered pieces for the admin's users and activity screens: no chart library, just
// boxes sized by their share, so the pages stay plain HTML.

const n = (value: number) => value.toLocaleString("en-GB");

export const StatTile: FC<{ label: string; value: number | string; hint?: string; dark?: boolean; explain?: string }> = ({ label, value, hint, dark, explain }) => (
  <div data-explain={explain} className={cn("rounded-md border p-4", dark ? "border-black bg-black text-white" : "border-gray-300 bg-white")}>
    <p className={cn("text-xs font-semibold uppercase tracking-wide", dark ? "text-[#e1f073]" : "text-gray-500")}>{label}</p>
    <p className="mt-1 text-2xl font-bold tabular-nums">{typeof value === "number" ? n(value) : value}</p>
    {hint ? <p className={cn("mt-0.5 text-xs", dark ? "text-white/60" : "text-gray-500")}>{hint}</p> : null}
  </div>
);

/** `explain` shows when someone rests on the title (Explainer.tsx, on the Activity screens). */
export const Panel: FC<{ title: string; children: ReactNode; className?: string; aside?: ReactNode; explain?: string }> = ({ title, children, className, aside, explain }) => (
  <section className={cn("rounded-md border border-gray-300 bg-white p-4", className)}>
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h2 className="text-sm font-bold" data-explain={explain}>
        {title}
      </h2>
      {aside}
    </div>
    {children}
  </section>
);

/** The first `top` of a list, the rest behind "Show N more" in a box that scrolls, so it never grows past a screen. */
export const Folded: FC<{ items: ReactNode[]; top?: number; className?: string }> = ({ items, top = items.length, className = "flex flex-col gap-1.5" }) => (
  <>
    <ol className={className}>{items.slice(0, top)}</ol>
    {items.length > top ? (
      <details className="mt-2">
        <summary className="cursor-pointer py-1 text-xs font-bold">Show {n(items.length - top)} more</summary>
        <ol className={cn(className, "mt-1 max-h-72 overflow-y-auto pr-1")}>{items.slice(top)}</ol>
      </details>
    ) : null}
  </>
);

/** One bar cut into its parts, each named under it. For a few parts of one whole. */
export const SplitBar: FC<{ parts: { label: string; value: number; tone: string; explain?: string }[]; empty: string }> = ({ parts, empty }) => {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  if (!total) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <div>
      <div aria-hidden className="flex h-7 gap-[2px] overflow-hidden rounded-md">
        {parts.map((p) => (p.value ? <span className="min-w-[4px]" key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.tone }} /> : null))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {parts.map((p) => (
          <li className="flex items-center gap-1.5" data-explain={p.explain} key={p.label}>
            <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: p.tone }} />
            {p.label} <b className="tabular-nums">{n(p.value)}</b>
            <span className="text-xs tabular-nums text-gray-500">{percent(p.value / total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** A ranked list with a bar per row, its width the row's share of the biggest. A row with `href` is a link from end to end; `top` folds the rest away. */
export const BarList: FC<{
  rows: { label: string; value: number; sub?: string; href?: string }[];
  empty?: string;
  top?: number;
}> = ({ rows, empty = "Nothing yet.", top }) => {
  if (!rows.length) return <p className="text-sm text-gray-500">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  const rowClass = "relative flex items-center justify-between gap-3 overflow-hidden rounded px-2 py-1 text-sm";
  return (
    <Folded
      top={top}
      items={rows.map((row, i) => {
        const inner = (
          <>
            <span aria-hidden className="absolute inset-y-0 left-0 rounded bg-[#e1f073]/60" style={{ width: `${(row.value / max) * 100}%` }} />
            <span className={cn("relative z-10 min-w-0 truncate", row.href && "group-hover:underline")} title={row.label}>
              {row.label || "(none)"}
            </span>
            <span className="relative z-10 flex-none tabular-nums text-gray-700">
              {n(row.value)}
              {row.sub ? <span className="ml-1.5 text-xs text-gray-500">{row.sub}</span> : null}
            </span>
          </>
        );
        return (
          <li key={`${row.label}-${i}`} className={row.href ? undefined : rowClass}>
            {row.href ? (
              <Link href={row.href} className={cn(rowClass, "group outline-1 -outline-offset-1 outline-black hover:outline focus-visible:outline")}>
                {inner}
              </Link>
            ) : (
              inner
            )}
          </li>
        );
      })}
    />
  );
};

/** "12%", "0.4%" under one in a hundred, "0%" for none. */
export const percent = (share: number) => {
  if (!share) return "0%";
  const pct = share * 100;
  return pct < 1 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
};

/** One column per day, its height the day's share of the busiest; the hover title says the numbers. */
export const DayColumns: FC<{ days: { day: string; value: number; title?: string }[]; height?: number }> = ({ days, height = 120 }) => {
  const max = Math.max(...days.map((d) => d.value), 1);
  return (
    <div>
      <div className="flex items-end gap-[2px]" style={{ height }}>
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end" title={d.title ?? `${d.day}: ${n(d.value)}`}>
            <div className={cn("w-full rounded-t-sm", d.value ? "bg-black group-hover:bg-[#5b6b12]" : "bg-gray-200")} style={{ height: `${Math.max(d.value ? 4 : 2, (d.value / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-gray-500">
        <span>{days[0]?.day}</span>
        <span>{days[days.length - 1]?.day}</span>
      </div>
    </div>
  );
};

export const TierBadge: FC<{ tier: string }> = ({ tier }) => (
  <span
    className={cn(
      "inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold capitalize",
      tier === "ultra" ? "bg-black text-[#e1f073]" : tier === "pro" ? "bg-[#e1f073] text-black" : tier === "basic" ? "border border-black bg-white text-black" : "bg-gray-100 text-gray-600",
    )}>
    {tier}
  </span>
);
