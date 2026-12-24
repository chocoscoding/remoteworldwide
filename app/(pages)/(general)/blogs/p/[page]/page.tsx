import { BlogIndex, blogIndexMetadata } from "../../blog-index";

// /blogs?page=N, rewritten here by next.config.mjs (a cached page may not read the query string).
// Never linked: /blogs/p/N redirects back to /blogs?page=N.
export const revalidate = 86400; // BLOG_REVALIDATE_S (app/lib/blog/data.ts); must be a literal.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props) {
  return blogIndexMetadata((await params).page);
}

export default async function Page({ params }: Props) {
  return <BlogIndex pageValue={(await params).page} />;
}
