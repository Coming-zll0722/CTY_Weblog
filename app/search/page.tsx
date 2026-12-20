import type { Metadata } from "next";
import { SearchClient } from "@/components/SearchClient";
import { getCategories } from "@/lib/api";

export const metadata: Metadata = {
  title: "搜索",
  description: "搜索文章、项目、分类和标签。",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";
  const requestedPage = Number(first(params.page));
  const categories = await getCategories();
  return (
    <SearchClient
      categories={categories}
      initialQuery={first(params.q).slice(0, 100)}
      initialCategory={first(params.category).slice(0, 100)}
      initialPage={Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1}
    />
  );
}
