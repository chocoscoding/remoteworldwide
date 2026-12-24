import { BLOG_CATEGORIES } from "@/app/lib/blog/categories";
import { CategoryPage, categoryMetadata } from "../category";

// /blogs/category/<slug>, page 1. Cached: see ../category.tsx.
export const revalidate = 86400; // BLOG_REVALIDATE_S (app/lib/blog/data.ts); must be a literal.

export function generateStaticParams() {
  return BLOG_CATEGORIES.map((c) => ({ slug: c.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return categoryMetadata((await params).slug, undefined);
}

export default async function Page({ params }: Props) {
  return <CategoryPage slug={(await params).slug} pageValue={undefined} />;
}
