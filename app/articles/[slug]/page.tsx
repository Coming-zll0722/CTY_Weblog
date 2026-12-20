import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MarkdownContent } from "@/components/MarkdownContent";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ZoomableImage } from "@/components/ZoomableImage";
import { ShareLink } from "@/components/ShareLink";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import {
  ApiError,
  formatDate,
  getPost,
  getPostContext,
  getPublicSettingsOrDefaults,
} from "@/lib/api";
import { extractHeadings } from "@/lib/markdown";
import { absoluteSiteUrl } from "@/lib/site-origin";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const article = await getPost(slug);
    return {
      title: article.seo_title ?? article.title,
      description: article.seo_description ?? article.summary,
      alternates: { canonical: `/articles/${article.slug}` },
      openGraph: {
        type: "article",
        title: article.title,
        description: article.summary,
        publishedTime: article.published_at ?? undefined,
        modifiedTime: article.updated_at,
        images: article.cover ? [{
          url: `/api/v1/media/${article.cover.storage_key}`,
          width: article.cover.width ?? undefined,
          height: article.cover.height ?? undefined,
          alt: article.cover.alt_text ?? article.title,
        }] : undefined,
      },
    };
  } catch {
    return {};
  }
}

export default async function ArticleDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let article;
  try {
    article = await getPost(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 301) redirect(error.message);
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const [context, settings] = await Promise.all([
    getPostContext(article.slug),
    getPublicSettingsOrDefaults(),
  ]);
  const { previous, next, related } = context;
  const headings = extractHeadings(article.content_md);
  const tagLinks = article.tags.map((tag, index) => article.tag_slugs[index] ? (
    <Link key={tag} href={`/tags/${article.tag_slugs[index]}`}>
      #{tag}
    </Link>
  ) : <span key={tag}>#{tag}</span>);
  const canonicalUrl = absoluteSiteUrl(`/articles/${article.slug}`);
  const articleJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    datePublished: article.published_at,
    dateModified: article.updated_at,
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Person", name: settings.authorName },
    image: article.cover
      ? absoluteSiteUrl(`/api/v1/media/${article.cover.storage_key}`)
      : undefined,
  }).replace(/</g, "\\u003c");

  return (
    <div className="section-shell article-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: articleJsonLd }} />
      <ReadingProgress />
      <header className="article-header">
        <Breadcrumbs section="文章" href="/articles" title={article.title} />
        <div className="article-info">
          {article.category_slug ? (
            <Link className="article-category" href={`/categories/${article.category_slug}`}>
              {article.category}
            </Link>
          ) : <span className="article-category">{article.category}</span>}
          <span>发布于 {formatDate(article.published_at)}</span>
          <span>更新于 {formatDate(article.updated_at)}</span>
          <span>{article.reading_time} 分钟</span>
          <ShareLink title={article.title} url={canonicalUrl} />
        </div>
        <h1>{article.title}</h1>
        <p>{article.summary}</p>
        {article.cover ? (
          <ZoomableImage
            src={`/api/v1/media/${article.cover.storage_key}`}
            alt={article.cover.alt_text ?? article.title}
            width={article.cover.width}
            height={article.cover.height}
            sizes="(max-width: 900px) 100vw, 720px"
          />
        ) : null}
      </header>
      {headings.length ? (
        <details className="mobile-toc">
          <summary>本文目录 · {headings.length} 节</summary>
          <nav>
            {headings.map((heading) => (
              <a className={heading.level === 3 ? "toc-child" : ""} href={`#${heading.id}`} key={`mobile:${heading.id}`}>
                {heading.title}
              </a>
            ))}
          </nav>
        </details>
      ) : null}
      <div className="article-layout">
        <article className="prose">
          <MarkdownContent source={article.content_md} />
        </article>
        <aside className="toc">
          <b>本文目录</b>
          {headings.map((heading) => (
            <a className={heading.level === 3 ? "toc-child" : ""} href={`#${heading.id}`} key={`${heading.level}:${heading.id}`}>
              {heading.title}
            </a>
          ))}
          {!headings.length ? <span>正文暂无分节</span> : null}
          {article.tags.length ? <b>文章标签</b> : null}
          {tagLinks}
        </aside>
      </div>
      {tagLinks.length ? <div className="tag-row mobile-tags">{tagLinks}</div> : null}
      {previous || next ? (
        <nav className="article-pagination" aria-label="相邻文章">
          {previous ? (
            <Link href={`/articles/${previous.slug}`}>
              <span>上一篇</span>{previous.title}
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/articles/${next.slug}`}>
              <span>下一篇</span>{next.title}
            </Link>
          ) : <span />}
        </nav>
      ) : null}
      {related.length ? (
        <section className="related-list">
          <div className="section-heading compact"><h2>相关文章</h2></div>
          <div className="article-list">
            {related.map((item) => (
              <article className="article-row" key={item.id}>
                <div>
                  <span className="article-category">{item.category}</span>
                  <h3><Link href={`/articles/${item.slug}`}>{item.title}</Link></h3>
                  <p>{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
