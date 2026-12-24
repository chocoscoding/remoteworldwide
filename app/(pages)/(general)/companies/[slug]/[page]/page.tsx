import { CompanyPage, companyMetadata } from "../company";

// /companies/<slug>?page=N, which next.config.mjs rewrites here so the page number is part of the
// path: a cached page may not read the query string. Cached like ../page.tsx; a bad or too high
// number is a 404.
export const revalidate = 86400; // profileCache in ../company.tsx; must be a literal.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string; page: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug, page } = await params;
  return companyMetadata(slug, page);
}

export default async function Page({ params }: Props) {
  const { slug, page } = await params;
  return <CompanyPage slug={slug} pageValue={page} />;
}
