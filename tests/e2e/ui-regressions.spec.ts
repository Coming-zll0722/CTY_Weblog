import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const widths = [
  320, 375, 390, 430, 599, 600, 700, 701, 720, 721, 768, 789, 790,
  900, 901, 959, 960, 980, 981, 1023, 1024, 1100, 1101, 1279, 1280, 1440, 1920,
];

async function checkAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
}

async function reflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`rich article scrolls locally and restores focus in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text: string) => { document.body.dataset.copied = text; } },
      });
    });
    await page.goto("/articles/full-stack-integration");
    await expect(page.locator(".mermaid-diagram svg")).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      await reflow(page);
      await expect.poll(() => page.evaluate(() =>
        document.querySelector(".reading-progress")!.getBoundingClientRect().top -
        document.querySelector(".cty-header")!.getBoundingClientRect().bottom
      )).toBe(0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await checkAxe(page);
    for (const selector of ["pre", ".table-scroll", ".math-scroll.display", ".mermaid-diagram"]) {
      const region = page.locator(selector);
      await expect(region).toHaveAttribute("tabindex", "0");
      await region.focus();
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => region.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
      expect(await region.evaluate((node) => {
        node.scrollLeft = node.scrollWidth;
        return node.scrollLeft + node.clientWidth === node.scrollWidth;
      })).toBe(true);
      await page.keyboard.press("Tab");
      await expect(region).not.toBeFocused();
    }
    await page.getByRole("button", { name: "复制代码" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-copied", `print("${"x".repeat(95)}")\n\n    # test\n`);
    await page.locator(".mobile-toc summary").click();
    await page.locator(".mobile-toc a").last().click();
    await expect(page.locator("#重复标题-1")).toBeInViewport();
    const anchor = await page.locator("#重复标题-1").boundingBox();
    expect(anchor!.y).toBeGreaterThanOrEqual((await page.getByRole("banner").boundingBox())!.height);
    const trigger = page.getByRole("button", { name: /放大图片/ });
    await trigger.click();
    const close = page.getByRole("button", { name: "关闭图片" });
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    expect(errors).toEqual([]);
  });

  test(`admin navigation and preview fit their container in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      const data = path.endsWith("/auth/me")
        ? { display_name: "测试用户", email: "editor@example.com" } : [];
      return route.fulfill({ json: { success: true, data }, headers: {
        "access-control-allow-origin": new URL(page.url()).origin,
        "access-control-allow-credentials": "true",
      } });
    });
    await page.goto("/admin");
    await page.getByRole("button", { name: "文章", exact: true }).click();
    await page.getByLabel("Markdown", { exact: true }).fill("```text\n" + "x".repeat(140) + "\n```");
    await expect(page.locator(".admin-preview pre")).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      await reflow(page);
      await expect(page.getByRole("button", { name: "退出登录" })).toBeVisible();
      expect(await page.locator(".admin-workspace > aside button").evaluateAll((nodes) =>
        nodes.every((node) => node.clientHeight < 60 && node.clientWidth >= node.scrollWidth)
      )).toBe(true);
      expect(await page.locator(".admin-editor").evaluate((node) =>
        node.scrollWidth === node.clientWidth && node.clientWidth >= 240
      )).toBe(true);
      if ([720, 721, 768].includes(width)) {
        expect((await page.locator(".admin-editor").boundingBox())!.width).toBeGreaterThan(600);
      }
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await checkAxe(page);
  });
}

test("detail metadata and search matches are readable and keyboard accessible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/full-stack-project");
  await expect(page.locator(".project-meta-list dt").first()).toHaveText("状态");
  await expect(page.locator(".project-meta-list dd").first()).toHaveText("active");
  await expect(page.locator(".project-detail")).not.toContainText("至今");
  await checkAxe(page);
  await page.goto("/search?q=跨栈");
  await expect(page.locator("mark").first()).toBeVisible();
  const field = page.getByRole("textbox", { name: "搜索文章和项目" });
  await field.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(field).toBeFocused();
  await expect(page.locator(".search-box")).toHaveCSS("outline-style", "solid");
  await checkAxe(page);
});

test("search page turns and clearing restore the same results on Back and Forward", async ({ page }) => {
  await page.route("**/api/v1/search?*", (route) => {
    const current = new URL(route.request().url()).searchParams.get("page");
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: { data: {
        items: [{ type: "post", slug: "example", title: `TCP ${current}`, summary: "示例" }],
        total: 12,
      } },
    });
  });
  await page.goto("/search?q=TCP");
  const heading = page.locator(".search-results h2");
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(heading).toHaveText("TCP 2");
  await page.goBack();
  await expect(heading).toHaveText("TCP 1");
  await page.goForward();
  await expect(heading).toHaveText("TCP 2");
  await page.getByRole("button", { name: "清除" }).click();
  await expect(page).toHaveURL(/\/search$/);
  await expect(page.getByRole("textbox")).toBeFocused();
  await page.goBack();
  await expect(heading).toHaveText("TCP 2");
});
