import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { ArticleSummary, MinimalHome } from "@/components/home/MinimalHome";
import { defaultPublicSettings, type PostListItem, type ProjectListItem } from "@/lib/api";

const articles = Array.from({ length: 6 }, (_, i) => ({
  id: String(i), title: `真实长标题 ${i}：协议边界、失败分析和重复验证`, slug: `post-${i}`,
  summary: `真实摘要 ${i}`, category: "网络", category_slug: "network", published_at: "2026-07-29T12:00:00Z",
} as PostListItem));
const projects = Array.from({ length: 4 }, (_, i) => ({
  id: String(i), title: `真实项目 ${i}`, slug: `project-${i}`, summary: "实际项目说明", tags: ["Python", "TCP"],
} as ProjectListItem));

test("home preserves full titles, public order and archive destinations", () => {
  const { container } = render(<MinimalHome articles={articles} projects={projects} settings={defaultPublicSettings} />);
  const recent = screen.getByRole("region", { name: "近期文章" });
  const more = screen.getByRole("region", { name: "更多近期文章" });
  const selected = screen.getByRole("region", { name: "代表项目" });
  expect(within(recent).getByRole("link", { name: "全部文章" })).toHaveAttribute("href", "/articles");
  expect(within(recent).getByRole("link", { name: articles[0].title })).toHaveAttribute("href", "/articles/post-0");
  expect(within(recent).getByRole("link", { name: "网络" })).toHaveAttribute("href", "/categories/network");
  expect(within(more).getByRole("link", { name: articles[3].title })).toHaveAttribute("href", "/articles/post-3");
  expect(within(recent).getAllByRole("article")).toHaveLength(1);
  expect(within(more).getAllByRole("article")).toHaveLength(3);
  expect(screen.getAllByText("2026/07/29")).toHaveLength(4);
  expect(Array.from(container.querySelectorAll(".cty-balance > section"))).toEqual([recent, selected, more]);
  expect(within(selected).getAllByRole("article")).toHaveLength(3);
  expect(within(selected).getByRole("link", { name: "全部项目" })).toHaveAttribute("href", "/projects");
  expect(within(selected).getByRole("link", { name: "真实项目 0" })).toHaveAttribute("href", "/projects/project-0");
  expect(within(selected).getAllByText("Python · TCP")).toHaveLength(3);
  expect(within(selected).getByRole("button", { name: "TCP 分帧实验" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "阅读文章" })).toHaveAttribute("href", "/articles");
  expect(screen.getByRole("link", { name: "探索项目" })).toHaveAttribute("href", "/projects");
  expect(screen.getByRole("heading", { name: "从头越" })).toBeInTheDocument();
  expect(screen.queryByText(/计划示例|未接入|Passed/)).not.toBeInTheDocument();
});

test("directions refer only to public cases, including a case outside the featured three", () => {
  const cases = projects.map((item, index) => index === 3 ? { ...item, slug: "fpga-timing-verification-lab" } : item);
  render(<MinimalHome articles={[]} projects={cases} settings={defaultPublicSettings} />);
  const stack = screen.getByRole("region", { name: "技术方向" });
  expect(within(stack).getByRole("link", { name: "能力地图" })).toHaveAttribute("href", "/stack");
  const skills = within(stack).getAllByRole("listitem");
  expect(skills).toHaveLength(3);
  expect(skills[0]).toHaveTextContent(/嵌入式通信验证.*TCP.*半帧/);
  expect(skills[1]).toHaveTextContent(/测试自动化与工具开发.*离线回放/);
  expect(skills[2]).toHaveTextContent(/数字电路与 FPGA 学习.*Verilog.*时序报告/);
  expect(within(skills[0]).getByRole("link")).toHaveAttribute("href", "/stack#capability-02");
  expect(within(skills[2]).getByRole("link")).toHaveAttribute("href", "/projects/fpga-timing-verification-lab");
  expect(within(screen.getByRole("region", { name: "代表项目" })).queryByText("真实项目 3")).toBeNull();
});

test("empty content keeps authored updates without demonstration articles or projects", () => {
  render(<MinimalHome articles={[]} projects={[]} settings={defaultPublicSettings} />);
  expect(screen.getByText(/文章正在整理/)).toBeInTheDocument();
  expect(screen.getByText(/项目正在整理/)).toBeInTheDocument();
  expect(screen.queryAllByRole("article")).toHaveLength(0);
  const focus = screen.getByRole("region", { name: "最近在做" });
  const updates = within(focus).getAllByRole("listitem");
  expect(updates).toHaveLength(3);
  expect(updates[0]).toHaveTextContent("继续整理执行模型、证据存储和报告之间的职责划分。");
  expect(updates[1]).toHaveTextContent("用小型可复现实验理解约束、跨时钟域与报告检查顺序。");
  expect(updates[2]).toHaveTextContent("把生成限制在候选环节，用规则、引用与人工审核保留判断链。");
  expect(within(focus).getByRole("link", { name: "关于我" })).toHaveAttribute("href", "/about");
  expect(within(focus).getByRole("link", { name: "成长时间轴" })).toHaveAttribute("href", "/timeline");
});

test.each([1, 2, 3])("an unavailable article feed does not suppress %i public projects", (count) => {
  render(<MinimalHome articles={null} projects={projects.slice(0, count)} settings={defaultPublicSettings} />);
  expect(screen.getAllByRole("article")).toHaveLength(count);
  expect(screen.getByText(/文章暂时无法加载/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "重试" })).toHaveAttribute("href", "/");
  expect(screen.queryByText(/文章正在整理/)).toBeNull();
});

test("a single article remains readable with failed project and media requests", () => {
  const article = { ...articles[0], cover: { id: "1", storage_key: "photo.png", alt_text: null, width: null, height: null } };
  const { container } = render(<MinimalHome articles={[article]} projects={null} settings={defaultPublicSettings} />);
  expect(screen.queryByText("继续阅读")).toBeNull();
  expect(screen.getByText(/项目暂时无法加载/)).toBeInTheDocument();
  const image = container.querySelector(".cty-thumb img")!;
  expect(image).toHaveAttribute("src", expect.stringContaining("/api/v1/media/photo.png?width=480&format=webp"));
  fireEvent.error(image);
  expect(image).not.toBeInTheDocument();
  expect(container.querySelector(".cty-thumb svg")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: article.title })).toHaveAttribute("href", "/articles/post-0");
});

test("uncategorized summaries keep a label without a misleading archive link", () => {
  render(<ArticleSummary article={{
    category: "未分类", category_slug: "", slug: "test", title: "无分类文章",
  } as PostListItem} />);
  expect(screen.getByText("未分类").closest("a")).toBeNull();
});
