import type { Metadata } from "next";
import Link from "next/link";
import { ArchivePagination, archivePage, archiveUrl } from "@/components/ArchivePagination";
import { notFound } from "next/navigation";
import { formatDate, getCategories, getPosts } from "@/lib/api";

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
  const base = `/categories/${slug}`;
  const category = (await getCategories()).find((item) => item.slug === slug);
  return category
    ? {
        title: category.name,
        description: category.description ?? `浏览 ${category.name} 分类下的技术文章。`,
        alternates: { canonical: archiveUrl(base, page) },
        robots: page > 1 ? { index: false, follow: true } : undefined,
      }
    : {};
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = archivePage((await searchParams).page);
  const base = `/categories/${slug}`;
  const [{ data: articles, meta }, categories] = await Promise.all([
    getPosts(15, { category: slug }, page),
    getCategories(),
  ]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.page_size));
  return (
    <div className="section-shell page-shell">
      <header className="page-heading">
        <h1>{category.name}</h1>
        {category.description ? <p>{category.description}</p> : null}
        <p>该分类下共有 {meta.total} 篇已发布文章。</p>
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
            <h2>该分类暂时没有已发布文章</h2>
            <p>可以返回全部文章，或按技术标签继续浏览。</p>
            <div className="hero-actions">
              <Link href="/articles">全部文章</Link>
              <Link href="/tags">技术标签</Link>
            </div>
          </div>
        ) : null}
        <ArchivePagination base={base} page={page} totalPages={totalPages} />
      </div>
    </div>
  );
}
