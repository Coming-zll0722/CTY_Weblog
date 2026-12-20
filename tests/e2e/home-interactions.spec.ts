import { expect, test } from "@playwright/test";

test("the frame experiment retains a partial payload and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("/");
  const launch = page.getByRole("button", { name: "TCP 分帧实验" });
  await launch.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "TCP 分帧实验" });
  await expect(dialog.getByText(/模拟输入/)).toBeVisible();
  await dialog.getByRole("button", { name: "末帧残缺" }).focus();
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("status")).toContainText("还差 1 字节");
  await dialog.getByRole("button", { name: "合并读取" }).click();
  await expect(dialog.getByRole("status")).toContainText("ABC · DE");
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(launch).toBeFocused();
});

test("quick search keeps the query, filters real results and opens a public project", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("banner").getByRole("link", { name: "搜索" });
  await trigger.focus();
  await page.keyboard.press("Control+k");
  const search = page.getByRole("dialog", { name: "站内搜索" });
  const input = search.getByRole("searchbox");
  await expect(input).toBeFocused();
  await input.fill("跨栈");
  await expect(search.getByText("跨栈集成文章")).toBeVisible();
  await search.getByRole("button", { name: "项目", exact: true }).click();
  await expect(search.getByText("跨栈集成文章")).toHaveCount(0);
  await expect(search.getByText("跨栈集成项目")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Meta+k");
  await expect(input).toHaveValue("跨栈");
  await expect(search.getByText("跨栈集成项目")).toBeVisible();
  await input.press("Enter");
  await expect(page).toHaveURL(/\/projects\/full-stack-project$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("跨栈集成项目");
});

test("saved night scene loads without a daylight request and keyboard users can skip the bar", async ({ page }) => {
  const assets: string[] = [];
  page.on("request", (req) => {
    if (/\/home\/(night|ridge)/.test(req.url())) assets.push(req.url());
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => window.localStorage.setItem("theme", "dark"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => assets.length).toBeGreaterThan(0);
  expect(assets.every((url) => url.includes("/night"))).toBe(true);
  await page.keyboard.press("Tab");
  await expect(page.getByText("跳到主要内容")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});
