"use client";

import { lazy, useCallback, useState } from "react";
import { ActionDialog } from "@/components/ui/ActionDialog";
import { Icon } from "@/components/ui/Icon";

const FrameExperiment = lazy(() => import("@/components/home/FrameExperiment").catch(() => ({
  default: function ExperimentFallback() {
    return <p role="alert">实验加载失败，请刷新页面重试。</p>;
  },
})));

export function FrameExperimentEntry({ projectSlug }: { projectSlug?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button type="button" className="cty-frame-entry" aria-haspopup="dialog"
        aria-label="TCP 分帧实验" onClick={() => setOpen(true)}>
        <span>TCP 分帧实验 <Icon name="arrow" /></span>
        <small>改变读取边界，观察两帧模拟数据如何还原。</small>
        <code aria-hidden="true"><b>03</b> 41 42 43　<b>02</b> 44 45</code>
      </button>
      {open && (
        <ActionDialog title="TCP 分帧实验" onDismiss={close}>
          <FrameExperiment />
          <a className="cty-dialog-link" href={projectSlug
            ? "/projects/" + encodeURIComponent(projectSlug) : "/search?q=TCP"}>
            {projectSlug ? "查看协议测试平台" : "查找 TCP 相关文章与项目"}<Icon name="arrow" size={16} />
          </a>
        </ActionDialog>
      )}
    </>
  );
}
