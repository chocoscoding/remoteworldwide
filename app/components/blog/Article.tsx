import type { FC, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { outlineLevel } from "@/app/lib/blog/articleLayout";
import NoImage from "./NoImage";
import type { BlogCategory } from "@/app/lib/blog/categories";
import type { RenderedPost } from "@/app/lib/blog/render";
import type { AuthorProfile, BlogStatus, Cta, LeadMagnet, PostCard as PostCardData } from "@/app/lib/blog/types";
import { absoluteUrl, jsonLd as serializeJsonLd, publisherNode, SITE_URL } from "@/app/lib/seo";
import AuthorStack from "./AuthorStack";
import CtaCard, { ctaHref } from "./CtaCard";
import LeadMagnetCard from "./LeadMagnetCard";
import PostBody from "./PostBody";
import PostCard, { formatPostDate } from "./PostCard";
import ReadingLayout from "./ReadingLayout";
import "./article.css";

export interface ArticlePost {
  slug: string;
  title: string;
  description: string;
  coverImage: string;
  tags: string[];
  status: BlogStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
  publishedAt: Date | string | null;
  authors: AuthorProfile[];
}

export interface ArticleData {
  post: ArticlePost;
  category: BlogCategory | null;
  leadMagnet: LeadMagnet | null;
  cta: Cta | null;
  magnets: LeadMagnet[];
  ctas: Cta[];
  featured: PostCardData[];
  related: PostCardData[];
}

export interface ArticleProps {
  data: ArticleData;
  rendered: RenderedPost;
  toolbar?: ReactNode;
  jsonLd?: boolean;
}

const Article: FC<ArticleProps> = ({ data, rendered, toolbar, jsonLd }) => {
  const { post, category, leadMagnet, cta, magnets, ctas, related } = data;
  const magnetsBySlug = Object.fromEntries(magnets.map((m) => [m.slug, m]));
  const ctasByKey = Object.fromEntries(ctas.map((c) => [c.key, c]));
  const url = absoluteUrl(`/blogs/${post.slug}`);
  const published = new Date(post.publishedAt ?? post.createdAt);
  const nextStep = cta ? { label: cta.buttonLabel, href: ctaHref(cta.key, "magnet-next", post.slug) } : undefined;
  const level = outlineLevel(rendered.toc.map((entry) => entry.level));
  const sections = rendered.toc.filter((entry) => entry.level === level);
  const byline = <AuthorStack authors={post.authors} size="md" meta={`${formatPostDate(published)} · ${rendered.readingMinutes} min read`} />;
  const title = post.title.trim();
  const accent = title.match(/\b(?:first remote job|remote jobs?|cover letters?|resume|interview)\b/i);
  const at = accent?.index ?? 0;

  const structured = jsonLd
    ? [
        {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title.replace(/\s+/g, " ").trim().slice(0, 110),
          description: post.description,
          // An empty url is invalid markup; with no cover the post simply names no image.
          ...(post.coverImage ? { image: { "@type": "ImageObject", url: post.coverImage } } : {}),
          datePublished: published.toISOString(),
          dateModified: new Date(post.updatedAt).toISOString(),
          author: post.authors.map((a) => ({ "@type": "Person", name: a.name, url: absoluteUrl(`/author/${a.slug}`) })),
          publisher: publisherNode,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          isPartOf: { "@type": "WebSite", "@id": `${SITE_URL}/#website` },
          url,
          wordCount: rendered.words,
          timeRequired: `PT${rendered.readingMinutes}M`,
          articleSection: category?.name ?? "Blog",
          keywords: post.tags.join(", "),
          inLanguage: "en",
          isAccessibleForFree: true,
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Blog", item: absoluteUrl("/blogs") },
            ...(category
              ? [{ "@type": "ListItem", position: 2, name: category.name, item: absoluteUrl(`/blogs/category/${category.slug}`) }]
              : []),
            { "@type": "ListItem", position: category ? 3 : 2, name: post.title, item: url },
          ],
        },
      ]
    : null;

  return (
    <div className="blog-article">
      {structured && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structured) }}
        />
      )}
      {toolbar}

      <header className="reading-header">
        <div className="reading-intro">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb">
              <Link href="/blogs">Blog</Link>
              {category && <><span aria-hidden>›</span><Link href={`/blogs/category/${category.slug}`}>{category.name}</Link></>}
              {post.status !== "PUBLISHED" && <span className="text-red-800">Draft preview</span>}
            </nav>
            <h1>{accent ? <>{title.slice(0, at)}<mark>{accent[0]}</mark>{title.slice(at + accent[0].length)}</> : title}</h1>
            <p>{post.description}</p>
            {byline}
          </div>
          <figure>
            {post.coverImage ? (
              <Image src={post.coverImage} alt={post.title} fill priority sizes="(max-width: 875px) 90vw, 570px" className="object-cover" />
            ) : <NoImage className="absolute inset-0" />}
          </figure>
        </div>
      </header>
      <ReadingLayout key={post.slug} url={url} entries={sections} byline={byline}
        closing={cta && <CtaCard cta={cta} variant="end" placement="end" blogSlug={post.slug} className="reading-offer" />}
        download={leadMagnet && (
          <LeadMagnetCard magnet={leadMagnet} variant="sidebar" placement="sidebar" blogSlug={post.slug}
            nextStep={nextStep} className="reading-download" />
        )}>
        <PostBody segments={rendered.segments} blogSlug={post.slug} leadMagnet={leadMagnet}
          magnetsBySlug={magnetsBySlug} cta={cta} ctasByKey={ctasByKey} nextStep={nextStep} />
      </ReadingLayout>
      {related.length > 0 && (
        <section
          className="reading-related border-t border-primary/10 pt-10"
          aria-label="Keep reading">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-extrabold tracking-tight text-primary md:text-3xl">Keep reading</h2>
            <Link
              href={category ? `/blogs/category/${category.slug}` : "/blogs"}
              className="text-sm font-bold text-primary underline decoration-2 underline-offset-2 hover:decoration-[#6c7a1e]">
              {category ? `More in ${category.name}` : "All posts"}
            </Link>
          </div>
          <div className="reading-cards mt-10 grid gap-x-8 gap-y-12">
            {related.map((p) => (
              <PostCard
                key={p.slug}
                post={p}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Article;
