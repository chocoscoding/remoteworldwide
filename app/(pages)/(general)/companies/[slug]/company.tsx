import CompanyCard from "./CompanyCard";
import JobTile from "@/app/components/main/JobTileV2";
import { notFound, permanentRedirect } from "next/navigation";
import type { CompanyList, CompanyWithJobsCount, JobTileType } from "@/types/main";
import Link from "next/link";
import CompanyLogo from "@/app/components/main/CompanyLogo";
import { cache } from "react";
import type { Metadata } from "next";
import { backendCachedOrNull, backendCachedWithCount, BOARD_TAGS } from "@/app/lib/backend";
import { absoluteUrl, breadcrumbJsonLd, jsonLd } from "@/app/lib/seo";
import LandingPage, { landingMetadata } from "@/app/components/landing/LandingPage";
import { landingBySlug, pageParam } from "@/app/lib/landing/catalogue";

// A company's page (or a company landing page: /companies/top, ...), shared by ./page.tsx (page 1)
// and ./[page] (?page=N, which next.config.mjs rewrites into the path). Both are cached pages, so
// nothing here may read the request (searchParams, cookies, headers, backend()): every read is a
// cached one. Until 2026-12-24 this page was force-dynamic: 33K function runs in 5 days, the most
// of any route (Vercel). Rebuilt at most once a day, or when a listing or company write expires
// BOARD_TAGS.companies / BOARD_TAGS.jobs (libs/query.ts).
export type PageValue = string | string[] | undefined;
const profileCache = { revalidate: 86400, tags: [BOARD_TAGS.companies, BOARD_TAGS.jobs] };
const fetchCompany = cache((slug:string) => {
  const url = `/companies/${encodeURIComponent(slug)}`;
  return backendCachedOrNull<CompanyWithJobsCount>(url, profileCache);
});
const companyPath = (slug:string,page:number) => `/companies/${encodeURIComponent(slug)}${page > 1 ? `?page=${page}` : ""}`;

// Until 2026-02-05 a company's page was /companies/<its name> (/companies/Xapo%20Bank), and Google
// and old LinkedIn, X and Telegram posts still link there. The site has no database, so the backend
// is asked: first the slug that name was given (slugify lower+strict, as the backend's companySlug),
// then its name search, keeping only an exact name (case, `+` for a space and extra spaces aside).
const nameKey = (name:string) => name.replace(/\s+/g," ").trim().toLowerCase();
const nameSlug = (name:string) => name.normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9\s-]/g,"").trim().replace(/[\s-]+/g,"-").toLowerCase();
const legacySlug = cache(async (param:string):Promise<string|null> => {
  let name=param;
  try { name=decodeURIComponent(param); } catch { /* A stray % stays as it is. */ }
  // Already slug-shaped: a slug no company has (a deleted one), not an old name. No more lookups.
  if(nameSlug(name)===name) return null;
  for(const candidate of new Set([name,name.replace(/\+/g," ")])) {
    const key=nameKey(candidate), slug=nameSlug(candidate);
    if(!key || !slug) continue;
    const derived=await fetchCompany(slug);
    if(derived && nameKey(derived.name)===key) return derived.slug;
    const match=(await backendCachedOrNull<CompanyList[]>(`/companies?find=${encodeURIComponent(key)}`, profileCache))?.find(item=>nameKey(item.name)===key);
    if(match?.slug) return match.slug;
    // Renamed since: an edit keeps the slug, so the old name's slug is still that company.
    if(derived) return derived.slug;
  }
  return null;
});

/** No company has this slug: an old name address moves to its company for good (308), anything else is a real 404. */
async function missingCompany(slug:string):Promise<never> {
  const target=await legacySlug(slug);
  if(target) permanentRedirect(companyPath(target,1));
  notFound();
}

export async function companyMetadata(slug:string,pageValue:PageValue):Promise<Metadata> {
  if (landingBySlug("companies",slug)) return landingMetadata("companies",slug,pageValue);
  const company=await fetchCompany(slug);
  if(!company) return {title:"Company Not Found",robots:{index:false,follow:true}};
  const page=pageParam(pageValue);
  if(page===null) notFound();
  const count=company.openJobsCount ?? company._count?.jobs ?? 0;
  const regions=company.hiringRegions?.length ? ` Hiring across ${company.hiringRegions.slice(0,4).join(", ")}.` : "";
  const title=`${company.name} Careers: ${count} Remote ${count===1 ? "Job" : "Jobs"}${page>1 ? `, Page ${page}` : ""} | Remote Worldwide`;
  const description=count>0 ? `${company.name} has ${count} open remote ${count===1 ? "role" : "roles"}.${regions} Explore current opportunities and apply.` : `There are no open roles at ${company.name} on Remote Worldwide right now. Explore the company and find similar companies hiring.`;
  const url=absoluteUrl(companyPath(company.slug,page));
  // By slug, so the image is kept in the shared cache (app/api/og/company/[slug]/route.tsx).
  const image=absoluteUrl(`/api/og/company/${encodeURIComponent(company.slug)}`);
  return {title:{absolute:title},description,alternates:{canonical:url},robots:{index:count>0,follow:true},openGraph:{type:"website",title,description,url,images:[image]},twitter:{card:"summary_large_image",title,description,images:[image]}};
}

export async function CompanyPage({slug,pageValue}:{slug:string;pageValue:PageValue}) {
  if(landingBySlug("companies",slug)) return <LandingPage kind="companies" slug={slug} page={pageValue} />;
  const page=pageParam(pageValue);
  if(page===null) notFound();
  const company=await fetchCompany(slug);
  if(!company) return missingCompany(slug);
  // All displayed jobs and pagination links are in the server HTML, including without JavaScript.
  const path = `/jobs/company/${company.id}?page=${page}`;
  const result = await backendCachedWithCount<JobTileType[]>(path, profileCache);
  const totalPages=Math.max(1,Math.ceil(result.count/50));
  if(page>totalPages) notFound();
  const profile=company.hiringProfile;
  const history=company.sponsorshipHistory?.matchStatus === "reviewed" ? company.sponsorshipHistory : null;
  const historySources=(history?.sourceUrls ?? (history?.sourceUrl ? [history.sourceUrl] : [])).filter(url=>{try{const parsed=new URL(url);return parsed.protocol==="https:" && (parsed.hostname==="dol.gov" || parsed.hostname.endsWith(".dol.gov"));}catch{return false;}});
  const data=[breadcrumbJsonLd([{name:"Companies",path:"/companies"},{name:company.name,path:companyPath(company.slug,page)}]),
    {"@context":"https://schema.org","@type":"Organization",name:company.name,url:company.website || absoluteUrl(companyPath(company.slug,1)),...(company.logo?{logo:company.logo}:{}),sameAs:[company.linkedin,company.twitter,company.facebook].filter(Boolean)},
    {"@context":"https://schema.org","@type":"ItemList",itemListElement:result.data.map((job,index)=>({"@type":"ListItem",position:(page-1)*50+index+1,name:job.title,url:absoluteUrl(`/jobs/${job.slug}`)}))}];
  // The navbar's width and side padding, so the page lines up with it and wide screens are used
  // (owner, 2026-11-05: it sat in 1350px under a 1680px bar).
  return <main className="rw-public min-h-screen pb-16">
    {data.map((node,index)=><script key={index} type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(node)}} />)}
    <div className="bg-white border-b border-primary py-10"><div className="rw-wrap"><Link href="/companies" className="mb-5 inline-block underline">← All companies</Link>
    <CompanyCard company={company} page={page}/>
        {profile && <dl className="mt-5 space-y-3 text-sm md:grid md:grid-cols-4 md:gap-4 md:space-y-0 lg:block lg:space-y-3">{[["Industry",profile.industry],["Company size",profile.size],["Headquarters",profile.hqCountry],["Remote policy",profile.remotePolicy]].map(([label,value])=>value?<div key={label}><dt className="font-semibold">{label}</dt><dd>{value}</dd></div>:null)}</dl>}
        {profile?.careersUrl && <a href={profile.careersUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block font-semibold underline">Company careers website</a>}
      </div></div><div className="rw-feed rw-wrap pt-12"><section aria-label="Open jobs"><h2 className="!text-3xl mb-6">{result.count} open {result.count===1?"role":"roles"}</h2>

        {history && <section aria-labelledby="sponsorship-history" className="mb-6 rounded-xl border p-5 text-sm">
          <h2 id="sponsorship-history" className="mb-2 text-lg font-bold">Historical H-1B employer records</h2>
          <p>{history.certifiedCases.toLocaleString()} certified Labor Condition Application cases with decisions from {history.periodStart} to before {history.periodEnd}.</p>
          {history.medianWage !== null && <p className="mt-2">Median reported annual starting wage: USD {history.medianWage.toLocaleString("en-US")}{history.wageSampleCount ? ` (${history.wageSampleCount} annual wage records)` : ""}.</p>}
          {history.topTitles.length>0 && <p className="mt-2">Common titles: {history.topTitles.join(", ")}.</p>}
          <p className="mt-3 text-gray-600">Historical LCA records are not visa approvals or a promise of sponsorship for a current opening. Check each job’s stated requirements.</p>
          {historySources.map((url,index)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" className="mr-4 mt-2 inline-block underline">DOL disclosure source {index+1}</a>)}
        </section>}
        {result.data.length ? result.data.map(job=><JobTile key={job.id} {...job} />) : <div className="rounded-xl border p-6"><h2 className="text-xl font-bold">No open roles right now</h2><p className="mt-2">Check back for new openings, or explore companies hiring below.</p></div>}
        {totalPages>1 && <nav aria-label="Job pagination" className="mt-6 flex items-center justify-between gap-4">
          {page>1 ? <Link rel="prev" href={companyPath(company.slug,page-1)} className="underline">Previous page</Link> : <span />}
          <span>Page {page} of {totalPages}</span>
          {page<totalPages ? <Link rel="next" href={companyPath(company.slug,page+1)} className="underline">Next page</Link> : <span />}
        </nav>}
      </section>
    <aside className="rw-similar" aria-labelledby="similar-companies"><h2 id="similar-companies" className="!text-xl font-bold">Similar companies hiring</h2>
      {company.similarCompanies?.length ? (
        <ul className="grid">
          {company.similarCompanies.map(item => (
            <li key={item.slug}>
              <Link href={`/companies/${item.slug}`} className="flex items-center gap-3 rounded-lg border p-4 hover:underline">
                <CompanyLogo name={item.name} logo={item.logo} />
                <span className="min-w-0 break-words">
                  <strong>{item.name}</strong>
                  <span className="block text-sm text-gray-600">{item._count.jobs} open {item._count.jobs === 1 ? "role" : "roles"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Link href="/companies/top" className="underline">Explore companies with open roles</Link>}
    </aside></div>
  </main>;
}
