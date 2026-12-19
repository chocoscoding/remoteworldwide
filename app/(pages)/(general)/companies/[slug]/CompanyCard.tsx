import HiringProfile from "@/app/components/main/HiringProfile";
import CompanyLogo from "@/app/components/main/CompanyLogo";
import Link from "next/link";
import { FaXTwitter, FaFacebookF, FaLinkedin, FaLink } from "react-icons/fa6";
import type { CompanyWithJobsCount } from "@/types/main";

export default function CompanyCard({ company, page }: { company: CompanyWithJobsCount; page: number }) {
  const links = [
    { href: company.website, Icon: FaLink, label: "Website" },
    { href: company.linkedin, Icon: FaLinkedin, label: "LinkedIn" },
    { href: company.facebook, Icon: FaFacebookF, label: "Facebook" },
    { href: company.twitter, Icon: FaXTwitter, label: "X" },
  ];
  return (
    <header className="rw-feed !bg-white">
      <div className="flex gap-4 items-start">
        <CompanyLogo trustScore={company.hiringScore ?? 100} name={company.name} logo={company.logo} size={88} className="size-12 sm:size-20" />
        <div>
          <h1 className="!text-3xl md:!text-5xl">
            {company.name} careers and remote jobs{page > 1 ? " · Page " + page : ""}
          </h1>
          <p className="my-5 leading-relaxed max-w-2xl whitespace-pre-line">{company.hiringProfile?.hiringAbout || company.about}</p>
          <div className="flex flex-wrap gap-2">
            {links.map(({ href, Icon, label }) =>
              href ? (
                <Link key={label} href={href} target="_blank" rel="noopener noreferrer" className="rw-pill">
                  <Icon />
                  {label}
                </Link>
              ) : null,
            )}
          </div>
        </div>
      </div>
      <div className="rw-box !py-2">
        <HiringProfile id={company.id} />
      </div>
    </header>
  );
}
