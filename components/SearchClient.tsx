"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { publicApiBase } from "@/lib/api";
import type { TaxonomyItem } from "@/lib/api";

type SearchResult = {
  type: "post" | "project";
  title: string;
  summary: string;
  slug: string;
};

export function SearchClient({
  categories = [],
  initialQuery = "",
  initialCategory = "",
  initialPage = 1,
}: {
  categories?: TaxonomyItem[];
  initialQuery?: string;
  initialCategory?: string;
  initialPage?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pushHistory = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [page, setPage] = useState(initialQuery.trim() ? initialPage : 1);
  const normalizedQuery = query.trim();
  const requestKey = JSON.stringify([normalizedQuery, category, page, attempt]);
  const [responseState, setResponseState] = useState<{
    key: string;
    status: "success" | "error";
    items: SearchResult[];
    suggestions: string[];
    total: number;
  } | null>(null);
  const current = responseState?.key === requestKey ? responseState : null;
  const loading = Boolean(normalizedQuery) && current === null;
  const failed = current?.status === "error";
  const results = current?.items ?? [];
  const suggestions = current?.suggestions ?? [];
  const total = current?.total ?? 0;

  useEffect(() => {
    const normalized = normalizedQuery;
    if (!normalized) {
      return;
    }
    const controller = new AbortController();
    let deadline: number | undefined;
    const timer = window.setTimeout(async () => {
      deadline = window.setTimeout(() => {
        controller.abort();
        setResponseState({ key: requestKey, status: "error", items: [], suggestions: [], total: 0 });
      }, 15000);
      try {
        const response = await fetch(
          `${publicApiBase}/search?q=${encodeURIComponent(normalized)}&page=${page}&page_size=10${category ? `&category=${encodeURIComponent(category)}` : ""}`,
          { signal: controller.signal, headers: { Accept: "application/json" } },
        );
        if (!response.ok) throw new Error("search failed");
        const body = await response.json() as {
          data?: { items: SearchResult[]; suggestions?: string[]; total?: number };
        };
        if (!Array.isArray(body.data?.items) || body.data.items.some((item) =>
          !item || !["post", "project"].includes(item.type) || !item.slug ||
          typeof item.slug !== "string" || typeof item.title !== "string" || typeof item.summary !== "string"
        )) throw new Error("invalid search response");
        if (!controller.signal.aborted) {
          setResponseState({
            key: requestKey, status: "success", items: body.data.items,
            suggestions: Array.isArray(body.data.suggestions)
              ? body.data.suggestions.filter((item) => typeof item === "string" && item.trim()) : [],
            total: typeof body.data.total === "number" ? body.data.total : body.data.items.length,
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResponseState({ key: requestKey, status: "error", items: [], suggestions: [], total: 0 });
        }
      } finally {
        window.clearTimeout(deadline);
      }
    }, 250);
    return () => {
      window.clearTimeout(deadline);
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [category, page, normalizedQuery, requestKey]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("category", category);
    if (page > 1) params.set("page", String(page));
    const nextUrl = params.size ? `/search?${params}` : "/search";
    if (location.pathname + location.search !== nextUrl) {
      const method = pushHistory.current ? "pushState" : "replaceState";
      window.history[method](window.history.state, "", nextUrl);
    }
    pushHistory.current = false;
  }, [category, page, query]);

  useEffect(() => {
    const restore = () => {
      if (location.pathname !== "/search") return;
      const params = new URLSearchParams(window.location.search);
      pushHistory.current = false;
      setResponseState(null);
      setAttempt((previous) => previous + 1);
      const restoredQuery = (params.get("q") ?? "").slice(0, 100);
      setQuery(restoredQuery);
      setCategory((params.get("category") ?? "").slice(0, 100));
      const restoredPage = Number(params.get("page") ?? "1");
      setPage(restoredQuery.trim() && Number.isSafeInteger(restoredPage) && restoredPage > 0 ? restoredPage : 1);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function changeQuery(value: string, explicit = false) {
    pushHistory.current = explicit || page > 1;
    if (value.trim() !== normalizedQuery || page !== 1) setResponseState(null);
    else if (explicit) setAttempt((previous) => previous + 1);
    setQuery(value.slice(0, 100));
    setPage(1);
    if (explicit) inputRef.current?.focus();
  }

  function goToPage(value: number) {
    pushHistory.current = true;
    setResponseState(null);
    setPage(value);
    inputRef.current?.focus();
  }

  return (
    <div className="section-shell page-shell search-page">
      <header className="page-heading">
        <h1>搜索</h1>
        <p>按标题、摘要、分类或技术名查找文章和项目。</p>
      </header>
      <div className="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          ref={inputRef}
          maxLength={100}
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
          placeholder="搜索文章、项目、技术或标签…"
          aria-label="搜索文章和项目"
          autoFocus
        />
        {query && <button type="button" onClick={() => changeQuery("", true)}>清除</button>}
      </div>
      {categories.length || category ? (
        <label className="search-filter">
          <span>分类</span>
          <select value={category} onChange={(event) => {
            pushHistory.current = true;
            setResponseState(null);
            setCategory(event.target.value);
            setPage(1);
          }}>
            <option value="">全部分类</option>
            {category && !categories.some((item) => item.slug === category) ? (
              <option value={category}>未知分类 · {category}</option>
            ) : null}
            {categories.map((item) => <option value={item.slug} key={item.id}>{item.name}</option>)}
          </select>
        </label>
      ) : null}
      {!normalizedQuery ? (
        <div className="search-empty">
          <p>可以试试</p>
          <div className="tag-row">
            {["TCP", "自动化测试", "Python", "FPGA", "架构"].map((item) => (
              <button type="button" onClick={() => changeQuery(item, true)} key={item}>{item}</button>
            ))}
          </div>
        </div>
      ) : loading ? (
        <div className="search-empty" role="status" aria-live="polite"><p>正在搜索…</p></div>
      ) : failed ? (
        <div className="search-empty" role="alert">
          <h2>搜索服务暂时不可用</h2>
          <p>请稍后重试，或从文章与项目页面继续浏览。</p>
          <div className="hero-actions">
            <button className="button secondary" onClick={() => {
              setAttempt((previous) => previous + 1);
              inputRef.current?.focus();
            }}>重试</button>
            <Link className="button secondary" href="/articles">全部文章</Link>
          </div>
        </div>
      ) : results.length ? (
        <div className="search-results">
          <p role="status">找到 {total} 条与“{query}”相关的内容</p>
          {results.map((item) => {
            const base = item.type === "post" ? "/articles" : "/projects";
            return (
              <Link href={`${base}/${item.slug}`} key={`${item.type}:${item.slug}`}>
                <span>{item.type === "post" ? "文章" : "项目"}</span>
                <div>
                  <h2><HighlightedText text={item.title} query={query} /></h2>
                  <p><HighlightedText text={item.summary} query={query} /></p>
                </div>
                <b aria-hidden="true">↗</b>
              </Link>
            );
          })}
          {total > 10 ? (
            <nav className="search-pagination" aria-label="搜索结果分页">
              <button disabled={page === 1} onClick={() => goToPage(page - 1)}>上一页</button>
              <span>第 {page} 页</span>
              <button disabled={page * 10 >= total} onClick={() => goToPage(page + 1)}>下一页</button>
            </nav>
          ) : null}
        </div>
      ) : (
        <div className="search-empty">
          <div role="status"><h2>{page > 1 ? "此页没有结果" : "暂时没有结果"}</h2></div>
          {page > 1 ? <button className="button secondary" onClick={() => goToPage(1)}>返回第一页</button> : null}
          <p>检查关键词，或尝试更宽泛的技术名称、分类和标签。</p>
          <div className="tag-row">
            {suggestions.map((item) => (
              <button type="button" onClick={() => changeQuery(item, true)} key={item}>{item}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const normalized = query.trim();
  if (!normalized) return text;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, index) =>
    part.localeCompare(normalized, undefined, { sensitivity: "accent" }) === 0
      ? <mark key={`${part}:${index}`}>{part}</mark>
      : part,
  );
}
