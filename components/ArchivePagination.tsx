import Link from "next/link";

export function archivePage(value?: string | string[]) {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function archiveUrl(base: string, page: number) {
  return page > 1 ? `${base}?page=${page}` : base;
}

export function ArchivePagination({ base, page, totalPages, label = "文章分页" }: {
  base: string;
  page: number;
  totalPages: number;
  label?: string;
}) {
  if (page > totalPages) {
    return <p className="empty-state">此页没有内容。<Link href={base}>返回第一页</Link></p>;
  }
  if (totalPages <= 1) return null;
  return (
    <nav className="archive-pagination" aria-label={label}>
      {page > 1 ? <Link href={archiveUrl(base, page - 1)} rel="prev">上一页</Link> : <span />}
      <span>第 {page} / {totalPages} 页</span>
      {page < totalPages ? <Link href={archiveUrl(base, page + 1)} rel="next">下一页</Link> : <span />}
    </nav>
  );
}
