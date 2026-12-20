import { useState } from "react";

const stream = [3, 65, 66, 67, 2, 68, 69];
const scenarios = [
  { label: "拆分读取", reads: [2, 5] },
  { label: "按帧读取", reads: [4, 3] },
  { label: "合并读取", reads: [7] },
  { label: "末帧残缺", reads: [4, 2] },
];

function hex(value: number) {
  return value.toString(16).toUpperCase().padStart(2, "0");
}

// This demo's application protocol uses one unsigned length byte per ASCII payload.
export function parseReads(bytes: number[], reads: number[]) {
  let offset = 0;
  const pending: number[] = [];
  const headers = new Set<number>();
  const steps = reads.map((size) => {
    const input = bytes.slice(offset, offset + size);
    pending.push(...input);
    offset += input.length;
    const output: string[] = [];
    while (pending.length) {
      headers.add(offset - pending.length);
      const length = 1 + pending[0];
      if (pending.length < length) break;
      output.push(String.fromCharCode(...pending.splice(0, length).slice(1)));
    }
    return { input: input.map(hex).join(" "), retained: pending.map(hex).join(" "), output };
  });
  const missing = pending.length ? 1 + pending[0] - pending.length : 0;
  return { steps, headers, offset, missing };
}

export default function FrameExperiment() {
  const [mode, setMode] = useState(0);
  const { reads } = scenarios[mode];
  const { steps, headers, offset, missing } = parseReads(stream, reads);

  return (
    <div className="cty-frames">
      <strong>模拟输入 · 十六进制</strong>
      <p>本例约定每帧首字节表示载荷长度。接收端按长度取出完整帧，余下字节留在缓冲区。</p>
      <div className="cty-frames-modes" role="group" aria-label="模拟读取方式">
        {scenarios.map(({ label }, index) => (
          <button key={label} type="button" aria-pressed={mode === index}
            onClick={() => setMode(index)}>{label}</button>
        ))}
      </div>
      <div className="cty-frames-track" role="img" aria-label={steps.map((step, index) =>
        "第 " + (index + 1) + " 次读取 " + step.input).join("，")}>
        {reads.map((size, index) => (
          <span key={index} style={{ gridColumn: "span " + size }}>
            {index === 0 ? "首读" : "续读"} {size} B
          </span>
        ))}
        {missing > 0 && <span className="absent-byte">缺</span>}
        {stream.map((byte, index) => {
          const absent = index >= offset;
          const header = headers.has(index);
          return (
            <div key={index} className={absent ? "absent-byte" : header ? "length-byte" : undefined}>
              {absent ? "–" : hex(byte)}
              <span>{absent ? "?" : header ? "长" : String.fromCharCode(byte)}</span>
            </div>
          );
        })}
      </div>
      <div role="status" aria-atomic="true">
        {steps.map(({ retained, output }, index) => (
          <div key={index} className="cty-frame-step">
            <span>{index === 0 ? "首读" : "续读"}</span>
            <span>缓冲 <b>{retained || "空"}</b></span>
            <span>输出 <b>{output.join(" · ") || "无"}</b></span>
          </div>
        ))}
        <p>{missing ? "末帧还差 " + missing + " 字节，等待续读。" :
          "已还原 " + steps.flatMap((step) => step.output).length + " 帧，缓冲区已清空。"}</p>
      </div>
    </div>
  );
}
