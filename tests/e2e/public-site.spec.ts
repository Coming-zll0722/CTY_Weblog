import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("visitor can move from the dashboard home to a complete article", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("从头越");
  await page.getByRole("region", { name: "近期文章", exact: true }).getByRole("link", { name: "全部文章" }).click();
  await expect(page).toHaveURL(/\/articles$/);
  const firstArticle = page.locator(".archive-list .article-row h2 a").first();
  const firstTitle = await firstArticle.innerText();
  await firstArticle.click();
  await expect(page).toHaveURL(/\/articles\/.+$/);
  await expect(page.getByRole("heading", { name: firstTitle, level: 1 })).toBeVisible();
  await expect(page.locator("article.prose")).not.toBeEmpty();
});

test("core public pages have no serious axe violations", async ({ page }) => {
  for (const route of ["/", "/articles", "/projects", "/stack", "/timeline", "/about", "/admin"]) {
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((item) =>
      item.impact === "serious" || item.impact === "critical"
    );
    expect(serious, `${route}: ${serious.map((item) => item.id).join(", ")}`).toEqual([]);
  }
});

test("home adapts across breakpoints without overflow or browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`); });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "代表项目" })).toBeVisible();
  await expect(page.locator(".home-status")).toHaveCount(0);
  for (const width of [320, 375, 390, 768, 1024, 1279, 1280, 1440, 1536, 1920]) {
    await page.setViewportSize({ width, height: 1024 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), { message: `${width}px overflow` }).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("mobile navigation restores focus and keeps the same content order", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "代表项目" })).toBeVisible();
  await expect(page.locator(".home-status")).toHaveCount(0);
  const project = await page.getByRole("region", { name: "代表项目" }).boundingBox();
  const recent = await page.getByRole("region", { name: "近期文章", exact: true }).boundingBox();
  expect(recent!.y).toBeLessThan(project!.y);
  const trigger = page.getByRole("button", { name: "打开导航菜单" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "导航菜单" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "关闭导航" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("link", { name: "联系", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole("link", { name: "技术栈" }).click();
  await expect(page).toHaveURL(/\/stack$/);
  await expect(page.getByRole("heading", { level: 1, name: "能力地图" })).toBeVisible();
});

test("home theme persists without placeholder metrics", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "显示设置" }).click();
  const theme = page.getByRole("button", { name: "深色" });
  await theme.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByText("计划示例", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/未接入|待接入|Passed/)).toHaveCount(0);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
});

test("top search reaches the existing search page with its query", async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "搜索" }).click();
  const search = page.getByRole("dialog", { name: "站内搜索" });
  await search.getByRole("searchbox", { name: "搜索文章和项目" }).fill("跨栈");
  await search.getByRole("link", { name: "完整搜索" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/search" && url.searchParams.get("q") === "跨栈");
  await expect(page.getByRole("textbox", { name: "搜索文章和项目" })).toHaveValue("跨栈");
  await expect(page.locator(".search-results")).toContainText("跨栈集成文章");
});
