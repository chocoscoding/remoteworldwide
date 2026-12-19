import { countryName } from "@/app/lib/jobs/locationChoice";
import { BarList } from "./Charts";

export default function ApplyCountries({ rows = [] }: { rows?: { country: string; count: number }[] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const bars = rows.map(({ country, count }) => ({
    label: countryName(country) || "Not provided",
    value: count,
    sub: total ? Math.round((100 * count) / total) + "%" : undefined,
  }));
  return (
    <div>
      <p className="mb-3 text-xs text-black/60">
        Country of residence selected by the visitor. Counts Apply clicks, including repeat clicks.
      </p>
      <BarList rows={bars.slice(0, 8)} empty="No apply clicks recorded for this breakdown yet." />
      {bars.length > 8 && (
        <details className="mt-2">
          <summary className="cursor-pointer py-1 text-xs font-bold">Show {bars.length - 8} more</summary>
          <BarList rows={bars.slice(8)} />
        </details>
      )}
    </div>
  );
}
