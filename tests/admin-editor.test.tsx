import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AdminApp } from "@/components/AdminApp";
import { emptyPost, emptyProject } from "@/components/admin/shared";

test("a pending save keeps later edits, serializes updates and stops after a version conflict", async () => {
  vi.useFakeTimers();
  const post = { ...emptyPost, id: "test", tag_ids: [], title: "初始文章", version: 1 };
  let finish!: (response: Response) => void;
  const versions: number[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/auth/me")) return Response.json({ data: { email: "test@example.com" } });
    if (init?.method === "PATCH") {
      versions.push(JSON.parse(String(init.body)).version);
      if (versions.length === 1) {
        return new Promise<Response>((resolve) => { finish = resolve; });
      }
      return Response.json({ error: { code: "VERSION_CONFLICT" } }, { status: 409 });
    }
    return Response.json({ data: url.includes("/admin/posts?") ? [post] : [] });
  }));
  await act(async () => { render(<AdminApp />); });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "文章" })); });
  fireEvent.click(screen.getByRole("button", { name: /^初始文章/ }));
  const title = screen.getByLabelText("标题");
  fireEvent.change(title, { target: { value: "第一版" } });
  await act(async () => { await vi.advanceTimersByTimeAsync(1501); });
  expect(screen.getByRole("button", { name: "保存修改" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "新建" })).toBeDisabled();
  fireEvent.change(title, { target: { value: "第二版" } });
  await act(async () => { finish(Response.json({ data: { ...post, title: "第一版", version: 2 } })); });
  expect(title).toHaveValue("第二版");
  await act(async () => { await vi.advanceTimersByTimeAsync(1501); });
  expect(screen.getByRole("alert")).toHaveTextContent("先复制本地修改");
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(versions).toEqual([1, 2]);
  expect(title).toHaveValue("第二版");
  vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: "项目" }));
  expect(title).toHaveValue("第二版");
});

test("failed session checks can be retried and logout still sends the CSRF cookie value", async () => {
  document.cookie = "engineering_notes_csrf=mock-csrf";
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ data: { email: "test@example.com" } }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<AdminApp />);
  fireEvent.click(await screen.findByRole("button", { name: "重新检查" }));
  fireEvent.click(await screen.findByRole("button", { name: "退出登录" }));
  expect(await screen.findByRole("heading", { name: "登录内容工作台" })).toBeVisible();
  const [url, init] = fetchMock.mock.calls[2];
  expect(url).toMatch(/\/auth\/logout$/);
  expect(init.method).toBe("POST");
  expect(init.headers.get("X-CSRF-Token")).toBe("mock-csrf");
});

test("paging keeps a draft and loading more post choices preserves linked IDs", async () => {
  const project = {
    ...emptyProject, title: "项目示例", id: "demo", version: 1,
    screenshot_media_ids: [], tag_ids: [], related_post_ids: ["old"],
  };
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const { pathname, searchParams } = new URL(url, "http://localhost");
    if (pathname.endsWith("/auth/me")) return Response.json({ data: { email: "test@example.com" } });
    if (pathname.endsWith("/projects")) return Response.json({ data: [project], meta: { total: 1 } });
    if (pathname.endsWith("/posts")) {
      const second = searchParams.get("page") === "2";
      const title = second ? "旧文章" : "新文章";
      return Response.json({ data: [{ id: second ? "old" : "new", title }], meta: { total: 101 } });
    }
    return Response.json({ data: [] });
  }));
  render(<AdminApp />);
  fireEvent.click(await screen.findByRole("button", { name: "文章" }));
  await screen.findByText("新文章");
  fireEvent.change(screen.getByLabelText("标题"), { target: { value: "未保存" } });
  fireEvent.click(screen.getByRole("button", { name: "下一页" }));
  await screen.findByText("旧文章");
  expect(screen.getByLabelText("标题")).toHaveValue("未保存");
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "项目" }));
  fireEvent.click(await screen.findByRole("button", { name: /^项目示例/ }));
  const related = screen.getByLabelText("关联文章（可多选）");
  expect(related).toHaveValue(["old"]);
  fireEvent.click(screen.getByRole("button", { name: "加载更多关联文章" }));
  expect(await screen.findByRole("option", { name: "旧文章" })).toBeVisible();
  expect(related).toHaveValue(["old"]);
  expect(screen.queryByRole("button", { name: "加载更多关联文章" })).toBeNull();
});
