"use client";

import { type ReactNode, Suspense, useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";

export function ActionDialog({ id, title, closeLabel = "关闭", onDismiss, children }: {
  id?: string;
  closeLabel?: string;
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const heading = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("input")?.focus();
    window.addEventListener("popstate", onDismiss);
    return () => {
      window.removeEventListener("popstate", onDismiss);
      dialog.close();
    };
  }, [onDismiss]);

  // Keep the modal outside the fixed header and the user's desktop-width canvas.
  return createPortal(
    <dialog
      id={id}
      className="cty-dialog"
      aria-modal="true"
      aria-labelledby={heading}
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === "Escape") {
          event.preventDefault();
          onDismiss();
        }
        if (event.key !== "Tab") return;
        const items = event.currentTarget.querySelectorAll<HTMLElement>(
          ":is(a[href],button:enabled,input:enabled)",
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }}
    >
      <div className="cty-sheet">
        <div className="cty-sheet-head">
          <h2 id={heading}>{title}</h2>
          <button type="button" aria-label={closeLabel} onClick={onDismiss}><Icon name="close" /></button>
        </div>
        <div className="cty-sheet-content">
          <Suspense fallback={<p role="status">正在加载…</p>}>{children}</Suspense>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
