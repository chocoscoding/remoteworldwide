import type { CompanyWithJobsCount } from "@/types/main";
import { backendCachedOrNull, BOARD_TAGS } from "@/app/lib/backend";
import { GET as card } from "../route";

// A company's share image by its slug, kept in the shared page cache (2026-12-24), like
// ../../job/[slug]: the ?name=&jobs= route next door renders once per CDN region. The old address
// keeps working for links already shared.
export const dynamic = "force-static";
export const revalidate = 86400; // profileCache in companies/[slug]/company.tsx; must be a literal.
export async function generateStaticParams() {
  return [];
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const company = await backendCachedOrNull<CompanyWithJobsCount>(`/companies/${encodeURIComponent(slug)}`, {
    revalidate: 86400,
    tags: [BOARD_TAGS.companies, BOARD_TAGS.jobs],
  }).catch(() => null);
  const count = company ? (company.openJobsCount ?? company._count?.jobs ?? 0) : 0;
  const query = company ? new URLSearchParams({ name: company.name, jobs: String(count), ...(company.logo ? { logo: company.logo } : {}) }) : new URLSearchParams();
  return card(new Request(`https://og.local/api/og/company?${query}`));
}
