import { BlogIndex, blogIndexMetadata } from "./blog-index";

// /blogs, page 1. Cached: see ./blog-index.tsx. Publishing or editing a post expires every page under
// /blogs (libs/query.ts refreshBlogPages); otherwise rebuilt at most once a day.
export const revalidate = 86400; // BLOG_REVALIDATE_S (app/lib/blog/data.ts); must be a literal.

export async function generateMetadata() {
  return blogIndexMetadata(undefined);
}

export default function Page() {
  return <BlogIndex pageValue={undefined} />;
}
