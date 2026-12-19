import HiringProfile from "@/app/components/main/HiringProfile";
import NotFound from "@/app/components/NotFound";
import CompanyClient from "./Client";
import { findCompany, findCompanyJobs } from "@/libs/query";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const companySlug = decodeURIComponent((await params).slug);
  const companyData = await findCompany(companySlug);
  if (!companyData) return <NotFound buttonType="link" title="Company" link="/heroshima/companies/create" />;
  const companyJobs = await findCompanyJobs(companyData.data.id, 1);
  return <><HiringProfile admin id={companyData.data.id} /><CompanyClient companyData={companyData.data} initialJobs={companyJobs.data} initialCount={companyJobs.count} /></>;
}
