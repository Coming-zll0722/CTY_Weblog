import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import FrameExperiment, { parseReads } from "@/components/home/FrameExperiment";
import QuickSearchPanel, { type SearchFilter } from "@/components/QuickSearchPanel";

afterEach(() => vi.unstubAllGlobals());

test("a stream yields the same frames across every possible read boundary", () => {
  const bytes = [1, 65, 2, 66, 67, 3, 68, 69, 70];
  for (let mask = 0; mask < 2 ** (bytes.length - 1); mask++) {
    const reads = [1];
    for (let i = 0; i < bytes.length - 1; i++) {
      if (mask & (1 << i)) reads.push(1);
      else reads[reads.length - 1]++;
    }
    const { steps, missing } = parseReads(bytes, reads);
    expect(steps.flatMap((step) => step.output)).toEqual(["A", "BC", "DEF"]);
    expect(missing).toBe(0);
  }
  const partial = parseReads(bytes, [6, 1]);
  expect(partial.missing).toBe(2);
  expect(partial.steps[1]).toEqual({ input: "44", retained: "03 44", output: [] });
});

test("the incomplete example displays retained bytes without emitting a second frame", () => {
  render(<FrameExperiment />);
  expect(screen.getByRole("status")).toHaveTextContent("已还原 2 帧");
  fireEvent.click(screen.getByRole("button", { name: "末帧残缺" }));
  const status = screen.getByRole("status");
  expect(status).toHaveTextContent("缓冲 02 44");
  expect(status).toHaveTextContent("还差 1 字节");
  expect(status).not.toHaveTextContent("DE");
  fireEvent.click(screen.getByRole("button", { name: "合并读取" }));
  expect(status).toHaveTextContent("ABC · DE");
});

function Search() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  return (
    <QuickSearchPanel query={query} setQuery={setQuery}
      filter={filter} setFilter={setFilter} onDismiss={() => {}} />
  );
}

async function settle() {
  await act(async () => { await vi.advanceTimersByTimeAsync(260); });
}

test("quick search waits for IME commit and filters both result types without refetching", async () => {
  vi.useFakeTimers();
  const request = vi.fn().mockResolvedValue(Response.json({ data: { total: 2, items: [
    { type: "post", title: "通信文章", summary: "示例", slug: "example" },
    { type: "project", title: "通信工具", summary: "示例", slug: "example" },
  ] } }));
  vi.stubGlobal("fetch", request);
  render(<Search />);
  const input = screen.getByRole("searchbox");
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: "tong" } });
  await settle();
  expect(request).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "通信" } });
  fireEvent.compositionEnd(input);
  await settle();
  expect(screen.getByRole("link", { name: /通信文章/ })).toHaveAttribute("href", "/articles/example");
  fireEvent.click(screen.getByRole("button", { name: "项目" }));
  expect(screen.queryByText("通信文章")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /通信工具/ })).toHaveAttribute("href", "/projects/example");
  expect(request).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("link", { name: "完整搜索" })).toHaveAttribute("href", "/search?q=" + encodeURIComponent("通信"));
});

test("changing query aborts work and a malformed result can be retried", async () => {
  vi.useFakeTimers();
  const request = vi.fn()
    .mockImplementationOnce(() => new Promise(() => {}))
    .mockResolvedValueOnce(Response.json({ data: { items: [null] } }))
    .mockResolvedValueOnce(Response.json({ data: { total: 0, items: [], suggestions: ["替代词"] } }));
  vi.stubGlobal("fetch", request);
  render(<Search />);
  fireEvent.click(screen.getByRole("button", { name: "TCP" }));
  await settle();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "UDP" } });
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  await settle();
  expect(screen.getByRole("alert")).toHaveTextContent("暂时不可用");
  fireEvent.click(screen.getByRole("button", { name: "重试" }));
  await settle();
  expect(screen.getByRole("status")).toHaveTextContent("没有匹配内容");
  expect(screen.getByRole("button", { name: "替代词" })).toBeVisible();
});
