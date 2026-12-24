import type { JobAndCompany } from "@/types/main";
import { backendCachedOrNull, jobReadCache } from "@/app/lib/backend";
import { jobLocations } from "@/app/lib/jobs/publicJobFacts";
import { GET as card } from "../route";

// A listing's share image by its slug, kept in the shared page cache (2026-12-24). The ?title=&company=
// route next door renders on the first fetch in every CDN region and again whenever a region drops
// it: ~3,000 function runs in 5 days (Vercel). Cached here like the listing itself, it renders about
// once a day per listing, wherever it is asked for. The old address keeps working for links already
// shared. Link previews and /api/og are let through the firewall (rule "Pass link previews").
export const dynamic = "force-static";
export const revalidate = 86400; // JOB_PAGE_REVALIDATE_S (app/lib/backend.ts); must be a literal.
// An empty list is what lets a slug not built at deploy be cached on its first fetch.
export async function generateStaticParams() {
  return [];
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  let slug = (await params).slug;
  try { slug = decodeURIComponent(slug); } catch { /* A stray % stays as it is. */ }
  const job = await backendCachedOrNull<JobAndCompany>(`/jobs/${encodeURIComponent(slug)}`, jobReadCache(slug)).catch(() => null);
  const query = job
    ? new URLSearchParams({ title: job.title, type: jobLocations(job.facts, job.region).join(", "), company: job.company.name, ...(job.company.logo ? { logo: job.company.logo } : {}) })
    : new URLSearchParams();
  // No job: the site card, as the old route answers a request without a title.
  return card(new Request(`https://og.local/api/og/job?${query}`));
}
