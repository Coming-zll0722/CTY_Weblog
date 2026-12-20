"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Only add a keyboard stop when the content actually needs horizontal scrolling.
export function ScrollRegion({ as: Element = "div", label, className, children }: {
  as?: "pre" | "div" | "span";
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (node.scrollWidth > node.clientWidth) {
        node.tabIndex = 0;
        node.setAttribute("role", "group");
        node.setAttribute("aria-label", label + "，可左右滚动");
      } else {
        node.removeAttribute("tabindex");
        node.removeAttribute("role");
        node.removeAttribute("aria-label");
      }
    });
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [label, children]);

  return <Element ref={(node: HTMLElement | null) => { ref.current = node; }} className={className}>{children}</Element>;
}
