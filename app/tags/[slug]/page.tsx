import type { Metadata } from "next";
import Link from "next/link";
import { ArchivePagination, archivePage, archiveUrl } from "@/components/ArchivePagination";
import { notFound } from "next/navigation";
import { formatDate, getPosts, getTags } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = archivePage((await searchParams).page);
  const base = `/tags/${slug}`;
  const tag = (await getTags()).find((item) => item.slug === slug);
  return tag
    ? {
        title: `#${tag.name}`,
        description: `浏览标记为 ${tag.name} 的技术文章。`,
        alternates: { canonical: archiveUrl(base, page) },
        robots: page > 1 ? { index: false, follow: true } : undefined,
      }
    : {};
}

export default async function TagPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = archivePage((await searchParams).page);
  const base = `/tags/${slug}`;
  const [{ data: articles, meta }, tags] = await Promise.all([
    getPosts(15, { tag: slug }, page),
    getTags(),
  ]);
  const tag = tags.find((item) => item.slug === slug);
  if (!tag) notFound();
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.page_size));
  return (
    <div className="section-shell page-shell">
      <header className="page-heading">
        <h1>#{tag.name}</h1>
        <p>该标签下共有 {meta.total} 篇已发布文章。</p>
      </header>
      <div className="article-list archive-list">
        {articles.map((article) => (
          <article className="article-row" key={article.id}>
            <div>
              <h2><Link href={`/articles/${article.slug}`}>{article.title}</Link></h2>
              <p>{article.summary}</p>
            </div>
            <aside>
              <time dateTime={article.published_at ?? undefined}>{formatDate(article.published_at)}</time>
              <span>{article.reading_time} 分钟</span>
            </aside>
          </article>
        ))}
        {!articles.length && page === 1 ? (
          <div className="empty-state">
            <h2>该标签暂时没有已发布文章</h2>
            <p>可以返回全部文章，或按主题分类继续浏览。</p>
            <div className="hero-actions">
              <Link href="/articles">全部文章</Link>
              <Link href="/categories">主题分类</Link>
            </div>
          </div>
        ) : null}
        <ArchivePagination base={base} page={page} totalPages={totalPages} />
      </div>
    </div>
  );
}
