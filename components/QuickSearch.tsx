"use client";

import { lazy, useCallback, useEffect, useState } from "react";
import type { SearchFilter } from "@/components/QuickSearchPanel";
import { ActionDialog } from "@/components/ui/ActionDialog";
import { Icon } from "@/components/ui/Icon";

const QuickSearchPanel = lazy(() => import("@/components/QuickSearchPanel").catch(() => ({
  default: function SearchFallback() {
    return <p role="alert">快捷搜索加载失败，请打开<a href="/search">完整搜索</a>。</p>;
  },
})));

export function SearchEntry() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey
        || event.isComposing || event.defaultPrevented || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (!document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) setOpen(true);
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <a
        href="/search"
        className="cty-tool"
        aria-label="搜索"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+k Meta+k"
        title="搜索 (Ctrl / ⌘ + K)"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          if (typeof HTMLDialogElement.prototype.showModal === "function") setOpen(true);
          else window.location.assign("/search");
        }}
      >
        <Icon name="search" size={21} />
      </a>
      {open && (
        <ActionDialog title="站内搜索" onDismiss={close}>
          <QuickSearchPanel
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            onDismiss={close}
          />
        </ActionDialog>
      )}
    </>
  );
}
