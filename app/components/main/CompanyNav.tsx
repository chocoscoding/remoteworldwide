"use client";
import { REGIONS } from "@/app/lib/landing/catalogue";
import { Fragment } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
const links = [
  ["", "All companies"],
  ["top", "Top companies hiring"],
  ["hiring-in-usa", "Hiring in the US"],
  ["hiring-in-uk", "Hiring in the UK"],
  ["hiring-in-europe", "Hiring in Europe"],
  ["h1b-visa-sponsors", "H-1B visa sponsors"],
  ["skilled-worker-visa-sponsors", "Skilled Worker visa sponsors"],
];
const extra = REGIONS.filter((region) => !links.some(([slug]) => slug === "hiring-in-" + region.slug));
export default function CompanyNav({ current = "" }: { current?: string }) {
  const router = useRouter();
  const selected = extra.find((region) => current === "hiring-in-" + region.slug);
  return (
    <nav aria-label="Company lists" className="rw-tabs">
      {links.map(([key, name]) => (
        <Fragment key={key}>
          {key === "h1b-visa-sponsors" && (
            <select
              aria-label="More regions"
              className="rw-pill cursor-pointer"
              value={selected?.slug || ""}
              onChange={(e) => router.push("/companies/hiring-in-" + e.target.value)}
            >
              <option disabled value="">
                More regions
              </option>
              {extra.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.slug === "worldwide" ? "Worldwide" : r.name}
                </option>
              ))}
            </select>
          )}
          <Link
            href={key ? "/companies/" + key : "/companies"}
            aria-current={key === current ? "page" : undefined}
            className="rw-pill"
          >
            {name}
          </Link>
        </Fragment>
      ))}
    </nav>
  );
}
