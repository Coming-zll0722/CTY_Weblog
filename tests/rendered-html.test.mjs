import assert from "node:assert/strict";
import test from "node:test";

const post = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "从协议分析到自动化执行：网络测试工具的设计方法",
  slug: "tcp-udp-test-platform-design",
  summary: "网络测试工具的设计方法。",
  content_md: "# 示例正文\n\n## 安全渲染\n\n<script>alert('xss')</script>\n\n```python\nprint('ok')\n```\n\n```mermaid\nflowchart LR\n  API --> DB\n```",
  category: "测试工具开发",
  category_slug: "test-tools",
  category_id: null,
  tags: ["Python", "TCP"],
  tag_slugs: ["python", "tcp"],
  reading_time: 8,
  seo_title: null,
  seo_description: null,
  published_at: "2026-07-18T00:00:00Z",
  updated_at: "2026-07-21T00:00:00Z",
};

const project = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "嵌入式通信协议自动化测试平台",
  slug: "protocol-test-platform",
  summary: "统一用例、数据帧、设备适配、断言与报告。",
  content_md: "# 项目",
  background_md: "重复测试需要统一入口。",
  problem_md: "",
  role_md: "架构设计与核心开发。",
  architecture_md: "",
  features_md: "",
  challenges_md: "",
  solutions_md: "",
  outcomes_md: "建立统一执行模型。",
  next_steps_md: "",
  confidentiality_note: "使用模拟数据。",
  status: "持续迭代",
  tags: ["Python", "FastAPI"],
  started_at: "2025-01-01",
  ended_at: null,
  repo_url: null,
  demo_url: null,
  is_public: true,
  confidentiality_checked: true,
  featured: true,
  sort_order: 0,
  version: 1,
  cover_media_id: null,
  cover: null,
  screenshots: [],
  screenshot_media_ids: [],
  related_posts: [],
  related_post_ids: [],
  deleted_at: null,
  updated_at: "2026-07-21T00:00:00Z",
};

function mockApi(input) {
  const url = new URL(typeof input === "string" ? input : input.url);
  if (!url.pathname.startsWith("/api/v1")) return null;
  if (url.pathname === "/api/v1/posts") {
    if (url.searchParams.has("category") || url.searchParams.has("tag")) {
      const collection = url.searchParams.get("category") ?? url.searchParams.get("tag");
      const page = Number(url.searchParams.get("page"));
      const size = Number(url.searchParams.get("page_size"));
      const total = collection === "history" ? 101 : 0;
      const start = (page - 1) * size;
      const data = Array.from({ length: Math.min(size, Math.max(0, total - start)) }, (_, i) => ({
        ...post, id: String(start + i), slug: `entry-${start + i + 1}`,
      }));
      return Response.json({ success: true, data, meta: { page, page_size: size, total } });
    }
    return Response.json({ success: true, data: [post], meta: { page: 1, page_size: 20, total: 1 } });
  }
  if (url.pathname === `/api/v1/posts/${post.slug}`) {
    return Response.json({ success: true, data: post });
  }
  if (url.pathname === `/api/v1/posts/${post.slug}/context`) {
    return Response.json({ success: true, data: { previous: null, next: null, related: [] } });
  }
  if (url.pathname === "/api/v1/projects") {
    return Response.json({ success: true, data: [project], meta: { page: 1, page_size: 20, total: 1 } });
  }
  if (url.pathname === `/api/v1/projects/${project.slug}`) {
    return Response.json({ success: true, data: project });
  }
  if (url.pathname === "/api/v1/timelines") {
    return Response.json({ success: true, data: [] });
  }
  if (url.pathname === "/api/v1/settings/public") {
    return Response.json({
      success: true,
      data: {
        "public.site_name": "可配置工程笔记",
        "public.author_name": "测试作者",
        "public.brand_mark": "QA",
        "public.site_description": "由数据库设置驱动的站点说明。",
        "public.seo_description": "由数据库设置驱动的 SEO 描述。",
        "public.seo_keywords": ["工程测试", "可配置站点"],
        "public.contact_email": "settings@example.com",
        "public.github_url": "https://github.com/example",
        "public.footer_note": "公开设置已生效",
      },
    });
  }
  if (url.pathname === "/api/v1/links") {
    return Response.json({
      success: true,
      data: [{
        id: "44444444-4444-4444-8444-444444444444",
        name: "工程资料",
        url: "https://example.com/engineering",
        description: "公开资料",
      }],
    });
  }
  if (url.pathname === "/api/v1/categories" || url.pathname === "/api/v1/tags") {
    return Response.json({ success: true, data: [
      { id: "1", slug: "history", name: "历史记录" },
      { id: "2", slug: "empty", name: "待整理" },
    ] });
  }
  return Response.json(
    { success: false, error: { code: "NOT_FOUND", message: "Not found" } },
    { status: 404 },
  );
}

async function render(path = "/", accept = "text/html") {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => mockApi(input) ?? originalFetch(input, init);
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${path}`);
  try {
    const { default: worker } = await import(workerUrl.href);
    const response = await worker.fetch(
      new Request(`http://localhost${path}`, { headers: { accept } }),
      { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
      { waitUntil() {}, passThroughOnException() {} },
    );
    const body = await response.arrayBuffer();
    return new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("server-renders the technical publication home page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html lang="zh-CN"/i);
  assert.match(html, /测试作者/);
  assert.match(html, /可配置工程笔记/);
  assert.match(html, /最近在做/);
  assert.doesNotMatch(html, /src="\/home\/mountain-journey\.webp"/);
  assert.doesNotMatch(html, /计划示例/);
  assert.doesNotMatch(html, /GitHub 提交 · 待接入/);
  assert.doesNotMatch(html, /概念界面 · 非实际截图|Stars 未接入|Forks 未接入/);
  assert.match(html, /管理员入口/);
  assert.match(html, /工程笔记/);
  assert.match(html, /嵌入式通信协议自动化测试平台/);
  assert.match(html, /代表项目/);
  assert.match(html.replaceAll("<!-- -->", ""), /雄关漫道真如铁，而今迈步从头越。/);
  assert.match(html, /探索项目/);
  assert.doesNotMatch(html, /cty\.lab2|首页方案|模拟文章详情/);
  assert.doesNotMatch(html, /WORKFLOW|公开设置已生效|订阅 RSS/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("server-renders core public routes", async () => {
  for (const [path, expected] of [
    ["/articles", "问题排查"],
    ["/projects", "判断与验证"],
    ["/stack", "实际使用"],
    ["/about", "嵌入式软件测试"],
    ["/contact", "联系与订阅"],
  ]) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), new RegExp(expected));
  }
  const about = await render("/about");
  assert.match(await about.text(), /测试作者/);
});

test("retired pages return 404 and are absent from the sitemap", async () => {
  for (const path of ["/notes", "/resources"]) {
    assert.equal((await render(path)).status, 404, path);
  }
  const response = await render("/sitemap.xml");
  assert.equal(response.status, 200);
  assert.doesNotMatch(await response.text(), /\/(notes|resources)(?:<|\/)/);
});

test("links the feed from the footer and keeps the full subscription CTA on the contact page", async () => {
  for (const path of ["/", "/articles", "/about"]) {
    const response = await render(path);
    const page = await response.text();
    assert.match(page, /<a href="\/rss\.xml">RSS<\/a>/, path);
    assert.doesNotMatch(page, />订阅 RSS</, path);
  }

  const contact = await render("/contact");
  const html = await contact.text();
  assert.match(html, />订阅 RSS</);
  assert.match(html, /settings@example\.com/);
  assert.match(html, /工程资料/);
});

test("serves RSS with stable article links", async () => {
  const response = await render("/rss.xml");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /application\/rss\+xml/i);
  const xml = await response.text();
  assert.match(xml, /tcp-udp-test-platform-design/);
  assert.match(xml, /可配置工程笔记/);
  assert.match(xml, /由数据库设置驱动的 SEO 描述/);
});

test("renders database Markdown without executable HTML", async () => {
  const response = await render("/articles/tcp-udp-test-platform-design");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /安全渲染/);
  assert.match(html, /language-python/);
  assert.match(html, /class="token keyword"/);
  assert.match(html, /"name":"测试作者"/);
  // Vinext emits its own inline bootstrap scripts. The security boundary here is
  // that untrusted Markdown cannot preserve or execute the submitted payload.
  assert.doesNotMatch(html, /alert\('xss'\)|&lt;script&gt;alert/i);
});

test("renders Mermaid Markdown during RSC client navigation", async () => {
  const response = await render(
    "/articles/tcp-udp-test-platform-design.rsc",
    "text/x-component",
  );
  assert.equal(response.status, 200);
  const payload = await response.text();
  assert.match(payload, /tcp-udp-test-platform-design/);
  assert.match(payload, /flowchart LR\\n  API --> DB/);
  assert.doesNotMatch(payload, /\[object Object\]/);
  assert.doesNotMatch(payload, /"digest":/);
});

for (const section of ["categories", "tags"]) {
  test(`${section} archives expose item 101 and distinguish missing, empty and past-end pages`, async () => {
    const base = `/${section}/history`;
    const first = await (await render(base)).text();
    assert.match(first, new RegExp(`href="/${section}/history[?]page=2"`));
    const last = await (await render(`${base}?page=7`)).text();
    assert.match(last, /href="\/articles\/entry-101"/);
    assert.match(last, new RegExp(`href="/${section}/history[?]page=6"`));
    assert.doesNotMatch(last, /rel="next"/);
    assert.match(await (await render(`${base}?page=8`)).text(), /返回第一页/);
    assert.match(await (await render(`/${section}/empty`)).text(), /暂时没有已发布文章/);
    assert.equal((await render(`/${section}/missing`)).status, 404);
  });
}
