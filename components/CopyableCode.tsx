"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { ScrollRegion } from "@/components/ScrollRegion";

export function CopyableCode({ children, text }: { children: ReactNode; text: string }) {
  const [status, setStatus] = useState("");
  const attempt = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => {
    attempt.current++;
    window.clearTimeout(timer.current);
  }, [text]);

  const copy = async () => {
    const current = ++attempt.current;
    window.clearTimeout(timer.current);
    setStatus("正在复制…");
    try {
      await navigator.clipboard.writeText(text);
      if (current !== attempt.current) return;
      setStatus("已复制");
      timer.current = window.setTimeout(() => setStatus(""), 2000);
    } catch {
      if (current === attempt.current) setStatus("复制失败，请手动选择代码复制。");
    }
  };

  return (
    <div className="code-block">
      <div className="code-tools">
        <span role="status">{status}</span>
        <button type="button" onClick={copy} aria-label="复制代码">复制</button>
      </div>
      <ScrollRegion as="pre" label="代码">{children}</ScrollRegion>
    </div>
  );
}
