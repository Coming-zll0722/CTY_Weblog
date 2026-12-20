import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { publicApiBase } from "@/lib/api";

const labels = { all: "全部", post: "文章", project: "项目" };
export type SearchFilter = keyof typeof labels;
type Result = {
  type: Exclude<SearchFilter, "all">;
  slug: string;
  title: string;
  summary: string;
};

function validResult(item: Result) {
  return item && (item.type === "post" || item.type === "project")
    && typeof item.title === "string" && typeof item.summary === "string"
    && typeof item.slug === "string" && item.slug.trim();
}

type PanelProps = {
  query: string;
  setQuery: (value: string) => void;
  filter: SearchFilter;
  setFilter: (value: SearchFilter) => void;
  onDismiss: () => void;
};

export default function QuickSearchPanel({ query, setQuery, filter, setFilter, onDismiss }: PanelProps) {
  const input = useRef<HTMLInputElement>(null);
  const [composing, setComposing] = useState(false);
  const term = query.trim();

  function choose(value: string) {
    setQuery(value);
    input.current?.focus();
  }

  return (
    <div className="cty-find">
      <div className="cty-find-field">
        <Icon name="search" />
        <input
          autoFocus
          ref={input}
          type="search"
          autoComplete="off"
          aria-label="搜索文章和项目"
          placeholder="搜索文章、项目或技术"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={(event) => {
            setQuery(event.currentTarget.value);
            setComposing(false);
          }}
          onKeyDown={(event) => {
            if (composing || event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key !== "Enter" && event.key !== "ArrowDown") return;
            const first = event.currentTarget.closest("dialog")?.querySelector<HTMLAnchorElement>(".cty-match");
            event.preventDefault();
            if (event.key === "Enter") first?.click();
            else first?.focus();
          }}
        />
      </div>
      <div className="cty-find-bar">
        <div role="group" aria-label="搜索范围">
          {(Object.keys(labels) as SearchFilter[]).map((value) => (
            <button type="button" key={value} aria-pressed={filter === value}
              onClick={() => setFilter(value)}>{labels[value]}</button>
          ))}
        </div>
        <a className="cty-dialog-link" href={term ? "/search?q=" + encodeURIComponent(term) : "/search"}>
          完整搜索<Icon name="arrow" size={16} />
        </a>
      </div>
      {!term ? (
        <div className="cty-find-hints">
          <p>可以试试</p>
          {["TCP", "自动化测试", "Python", "FPGA"].map((word) => (
            <button type="button" key={word} onClick={() => choose(word)}>{word}</button>
          ))}
        </div>
      ) : composing ? <p role="status">输入中…</p> : (
        <SearchMatches key={term} term={term} filter={filter} choose={choose} onDismiss={onDismiss} />
      )}
    </div>
  );
}

// The public endpoint ranks both kinds together. Filter loaded matches only and
// expose the remaining pages even if the first page contains no selected kind.
function SearchMatches({ term, filter, choose, onDismiss }: {
  term: string;
  filter: SearchFilter;
  choose: (value: string) => void;
  onDismiss: () => void;
}) {
  const [request, setRequest] = useState({ page: 1 });
  const [matches, setMatches] = useState<Result[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"loading" | "error" | "done">("loading");

  useEffect(() => {
    const controller = new AbortController();
    let deadline: number;
    const timer = window.setTimeout(async () => {
      deadline = window.setTimeout(() => {
        controller.abort();
        setStatus("error");
      }, 15000);
      try {
        const params = new URLSearchParams({ q: term, page: String(request.page), page_size: "20" });
        const response = await fetch(publicApiBase + "/search?" + params, {
          signal: controller.signal, headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error();
        const { data } = await response.json() as {
          data?: { items?: Result[]; total?: number; suggestions?: unknown[] };
        };
        if (controller.signal.aborted) return;
        if (!Array.isArray(data?.items) || !data.items.every(validResult)) throw new Error();
        const items: Result[] = data.items;
        setMatches((previous) => [...previous, ...items]);
        setTotal(typeof data.total === "number" && Number.isSafeInteger(data.total) ? data.total : items.length);
        if (Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions.filter((text): text is string =>
            typeof text === "string" && Boolean(text.trim())));
        }
        setStatus("done");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      } finally {
        window.clearTimeout(deadline);
      }
    }, request.page === 1 ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      controller.abort();
    };
  }, [term, request]);

  const shown = matches.filter((item) => filter === "all" || item.type === filter);
  const more = request.page * 20 < total;
  const count = more ? "已加载 " + matches.length + " / " + total + " 条，" : "";
  return (
    <>
      <p role="status">
        {status === "loading" ? "正在搜索…" : status === "error" ? "" : count + (
          shown.length ? labels[filter] + " " + shown.length + " 条"
            : more ? "当前范围暂无匹配，请加载更多。" : "没有匹配内容，请更换关键词或筛选范围。"
        )}
      </p>
      {shown.map((item) => (
        <Link key={item.type + item.slug} className="cty-match" onClick={onDismiss}
          href={(item.type === "post" ? "/articles/" : "/projects/") + encodeURIComponent(item.slug)}>
          <small>{labels[item.type]}</small>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
        </Link>
      ))}
      {!shown.length && status === "done" && suggestions.length > 0 && (
        <div className="cty-find-hints">
          {suggestions.map((word) => <button key={word} type="button" onClick={() => choose(word)}>{word}</button>)}
        </div>
      )}
      {status === "error" && <p role="alert">搜索服务暂时不可用，请稍后重试。</p>}
      {(status === "error" || more || request.page > 1 && status === "loading") && (
        <button type="button" className="cty-dialog-link" disabled={status === "loading"}
          onClick={() => {
            setStatus("loading");
            setRequest({ page: status === "error" ? request.page : request.page + 1 });
          }}>
          {status === "error" ? "重试" : "加载更多"}
        </button>
      )}
    </>
  );
}
