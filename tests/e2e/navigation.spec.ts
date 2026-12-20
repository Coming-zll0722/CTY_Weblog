import { expect, test } from "@playwright/test";

test("compact desktop keeps navigation and all content visible", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 768, 980, 1023, 1024, 1100, 1280, 1536, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    const top = page.getByRole("navigation", { name: "顶部导航" });
    if (width >= 960) await expect(top).toBeVisible();
    else await expect(top).toBeHidden();
    await expect(page.getByRole("heading", { level: 1, name: "从头越" })).toBeVisible();
    for (const name of ["近期文章", "代表项目", "技术方向", "最近在做"]) {
      await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("touch browser can restore automatic layout after a saved desktop reload", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:8766");
    await expect(page.getByRole("heading", { level: 1, name: "从头越", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "显示设置" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "桌面", exact: true }).click();
    await page.reload();
    await page.getByRole("button", { name: "恢复自动布局" }).tap();
    await expect(page.locator("html")).toHaveAttribute("data-layout", "auto");
    await expect(page.getByRole("button", { name: "打开导航菜单" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("manual desktop persists through navigation and reload and can return to automatic", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "从头越", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "显示设置" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "桌面", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "打开导航菜单" })).toBeInViewport();
  expect(await page.locator(".site-layout").evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThanOrEqual(1280);
  await page.getByRole("button", { name: "打开导航菜单" }).click();
  await page.getByRole("navigation", { name: "移动导航" }).getByRole("link", { name: "文章", exact: true }).click();
  await expect(page).toHaveURL(/\/articles$/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-layout", "desktop");
  await page.evaluate(() => window.scrollTo(600, 0));
  await expect(page.getByRole("button", { name: "恢复自动布局" })).toBeInViewport();
  await page.getByRole("button", { name: "恢复自动布局" }).click();
  await expect(page.getByRole("navigation", { name: "顶部导航" })).toBeHidden();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-layout", "auto");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("resizing to compact desktop closes the drawer and releases page scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 590, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "打开导航菜单" }).click();
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("primary and additional destinations work on a short screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 650 });
  await page.goto("/");
  const top = page.getByRole("navigation", { name: "顶部导航" });
  await expect(top.getByRole("link")).toHaveText(["首页", "文章", "项目", "技术栈", "时间轴", "关于我"]);
  await top.getByRole("link", { name: "文章" }).click();
  await expect(page).toHaveURL(/\/articles$/);
  await expect(top.getByRole("link", { name: "文章" })).toHaveAttribute("aria-current", "page");
  await top.getByRole("link", { name: "关于" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await top.getByRole("link", { name: "技术栈" }).click();
  await expect(page).toHaveURL(/\/stack$/);
});

test("unframed top brand follows the saved theme and the browser tab keeps the icon", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "从头越", exact: true })).toBeVisible();
  const brand = page.getByRole("banner").locator(".cty-brand");
  await expect(brand).toBeVisible();
  const lightColor = await brand.evaluate((element) => getComputedStyle(element).color);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /\/brand\/icon-light\.png$/);
  await page.getByRole("button", { name: "显示设置" }).click();
  await page.getByRole("button", { name: "深色" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await brand.evaluate((element) => getComputedStyle(element).color)).not.toBe(lightColor);
});

test("mobile drawer includes the same sections and closes after navigation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "从头越", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "打开导航菜单" }).click();
  const drawer = page.getByRole("dialog", { name: "导航菜单" });
  await expect(drawer.getByRole("link")).toHaveText(["首页", "文章", "项目", "技术栈", "时间轴", "关于我", "联系"]);
  await drawer.getByRole("link", { name: "技术栈" }).click();
  await expect(page).toHaveURL(/\/stack$/);
  await expect(drawer).toHaveCount(0);
});

test("sticky header covers both edges and keeps settings next to search", async ({ page }) => {
  for (const width of [320, 390, 768, 960, 1440, 1920]) {
    await page.setViewportSize({ width, height: 650 });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 350));
    const header = page.getByRole("banner");
    const bounds = (await header.boundingBox())!;
    expect(bounds.x).toBe(0);
    expect(bounds.y).toBe(0);
    expect(bounds.width).toBe(await page.evaluate(() => document.documentElement.clientWidth));
    const search = (await header.getByRole("link", { name: "搜索", exact: true }).boundingBox())!;
    const settings = (await header.getByRole("button", { name: "显示设置", exact: true }).boundingBox())!;
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "管理员入口" })).toHaveAttribute("href", "/admin");
    expect(settings.x).toBeGreaterThanOrEqual(search.x + search.width);
    expect(settings.x + settings.width).toBeLessThanOrEqual(bounds.width);
    await header.getByRole("button", { name: "显示设置", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "显示设置" });
    await expect(dialog.getByRole("button", { name: "深色" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "自动", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(header.getByRole("button", { name: "显示设置", exact: true })).toBeFocused();
  }
});

test("header tracks both scroll directions and stays independent on reading routes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 720 });
  await page.goto("/");
  const header = page.getByRole("banner");
  const tool = header.getByRole("button", { name: "显示设置" });
  const start = await tool.boundingBox();
  for (const [y, radius] of [[0, 0], [72, 15], [450, 30], [72, 15], [0, 0]]) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await expect.poll(() => header.evaluate((element) =>
      parseFloat(getComputedStyle(element, "::before").borderRadius)
    )).toBe(radius);
    expect(await tool.boundingBox()).toEqual(start);
  }
  await header.getByRole("link", { name: "文章" }).click();
  await expect(page).toHaveURL(/\/articles$/);
  await expect.poll(() => header.evaluate((element) => getComputedStyle(element, "::before").borderRadius)).toBe("30px");
  await header.getByRole("link", { name: "首页", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => header.evaluate((element) => getComputedStyle(element, "::before").borderRadius)).toBe("0px");
});

test("automatic appearance tracks the OS and explicit mode survives blocked storage in-page", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Unavailable", "SecurityError"); } });
  });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const root = page.locator("html");
  await page.getByRole("button", { name: "显示设置" }).click();
  const auto = page.getByRole("button", { name: "跟随系统" });
  await expect(auto).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "浅色" }).click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await auto.click();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "桌面", exact: true }).click();
  await expect(root).toHaveAttribute("data-layout", "desktop");
});
