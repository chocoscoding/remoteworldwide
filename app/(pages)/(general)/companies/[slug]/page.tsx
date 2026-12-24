import { CompanyPage, companyMetadata } from "./company";

// /companies/<slug>: a company, or a company landing page (/companies/top, ...). Cached: see
// ./company.tsx. ?page=N is rewritten to ./[page] by next.config.mjs.
export const revalidate = 86400; // profileCache in ./company.tsx; must be a literal.
// An empty list is what lets a slug not built at deploy be cached on its first visit.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return companyMetadata((await params).slug, undefined);
}

export default async function Page({ params }: Props) {
  return <CompanyPage slug={(await params).slug} pageValue={undefined} />;
}
