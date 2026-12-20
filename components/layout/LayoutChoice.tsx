export type LayoutMode = "auto" | "desktop";

export function LayoutChoice({ mode, onChange }: { mode: LayoutMode; onChange: (mode: LayoutMode) => void }) {
  return (
    <>
      <h3>页面布局</h3>
      <div className="cty-options" role="group" aria-label="页面布局" aria-describedby="layout-help">
        <button type="button" aria-pressed={mode === "auto"} onClick={() => onChange("auto")}>自动</button>
        <button type="button" aria-pressed={mode === "desktop"} onClick={() => onChange("desktop")}>桌面</button>
      </div>
      <p id="layout-help">桌面布局至少保留 1280 像素宽的正文，窄屏可左右滑动。</p>
    </>
  );
}
