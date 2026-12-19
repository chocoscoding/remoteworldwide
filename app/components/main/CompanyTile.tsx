import { CompanyList } from "@/types/main";
import { ArrowUpRight } from "lucide-react";
import CompanyLogo from "@/app/components/main/CompanyLogo";
import Image from "next/image";
import Link from "@/app/components/navigation/HoverPrefetchLink";
import React, { FC } from "react";

const CompanyTile: FC<{ forCompany?: boolean; companyData: CompanyList }> = ({ forCompany = false, companyData }) => {
  const jobCount = companyData._count.jobs;
  if (!forCompany)
    return (
      <Link href={"/companies/" + companyData.slug} className="rw-company">
        <CompanyLogo {...companyData} />
        <div className="min-w-0">
          <strong>{companyData.name}</strong>
          <p>{companyData.about}</p>
        </div>
        <span className="rw-roles">
          {jobCount ? jobCount + " open " + (jobCount === 1 ? "role" : "roles") : "Company profile"} <ArrowUpRight size={15} />
        </span>
      </Link>
    );
  return (
    <Link href={forCompany ? `/heroshima/companies/${companyData.slug}` : `/companies/${companyData.slug}`}>
      <div className="flex flex-col gap-3 bg-white p-3 rounded-lg group br-plain-press">
        <div className="flex w-full items-center">
          <div className="border-2 rounded-full p-1 w-fit h-fit aspect-square object-center flex-shrink-0 flex justify-center items-center">
            <Image loading="eager" src={companyData.logo} alt="logo" width={40} height={40} className="rounded-full flex-shrink-0" />
          </div>
          <p className="text-lg font-semibold text-primary ml-2">
            {companyData.name}
          </p>
        </div>
        <p className="text-gray-500 text-sm h-[60px] line-clamp-3">{companyData.about}</p>
        {/* No pill when a company has no open jobs; the row keeps the pill's 40px so every box is the same height. */}
        <div className="flex justify-between items-center min-h-10">
          {jobCount > 0 ? (
            <div className="bg-gray-100 p-2 rounded-md flex-shrink-0">{`${jobCount} job${jobCount === 1 ? "" : "s"} available`}</div>
          ) : (
            <span />
          )}
          <ArrowUpRight className="flex-shrink-0 text-gray-500 group-hover:text-[#7fb608]" />
        </div>
      </div>
    </Link>
  );
};

export default CompanyTile;
