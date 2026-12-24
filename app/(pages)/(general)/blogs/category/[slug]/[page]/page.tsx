import { CategoryPage, categoryMetadata } from "../../category";

// /blogs/category/<slug>?page=N, rewritten here by next.config.mjs (a cached page may not read the
// query string). /blogs/category/<slug>/N redirects back to ?page=N.
export const revalidate = 86400; // BLOG_REVALIDATE_S (app/lib/blog/data.ts); must be a literal.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string; page: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug, page } = await params;
  return categoryMetadata(slug, page);
}

export default async function Page({ params }: Props) {
  const { slug, page } = await params;
  return <CategoryPage slug={slug} pageValue={page} />;
}
