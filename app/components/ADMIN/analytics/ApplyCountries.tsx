import { countryName } from "@/app/lib/jobs/locationChoice";
import { BarList } from "./Charts";

export default function ApplyCountries({ rows = [], top = 8 }: { rows?: { country: string; count: number }[]; top?: number }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <BarList
      empty="No apply clicks recorded for this breakdown yet."
      rows={rows.map(({ country, count }) => ({
        label: countryName(country) || "Not provided",
        value: count,
        sub: total ? Math.round((100 * count) / total) + "%" : undefined,
      }))}
      top={top}
    />
  );
}
