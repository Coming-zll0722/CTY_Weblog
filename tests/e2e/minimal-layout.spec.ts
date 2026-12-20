import { expect, test } from "@playwright/test";
import path from "node:path";

test("C3 home aligns columns, wraps real titles and preserves mobile order", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "近期文章", exact: true })).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1080 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px`).toBe(true);
    const hero = (await page.locator(".cty-hero").boundingBox())!;
    const region = async (name: string) => (await page.getByRole("region", { name, exact: true }).boundingBox())!;
    const articles = await region("近期文章");
    const projects = await region("代表项目");
    const stack = await region("技术方向");
    const focus = await region("最近在做");
    expect(hero.x).toBe(0);
    expect(hero.width).toBe(width);
    expect(articles.y).toBeGreaterThan(hero.y + hero.height);
    const updates = await page.locator(".cty-now li").evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().top)
    );
    expect(updates).toHaveLength(3);
    expect(updates[0]).toBeLessThan(updates[1]);
    expect(updates[1]).toBeLessThan(updates[2]);
    expect(stack.y).toBeGreaterThan(projects.y + projects.height);
    expect(focus.y).toBeGreaterThan(stack.y + stack.height);
    expect(focus.x).toBe(stack.x);
    expect(focus.width).toBe(stack.width);
    if (width > 900) {
      expect(projects.y).toBe(articles.y);
      expect(projects.x).toBeGreaterThan(articles.x + articles.width);
      expect(articles.width / projects.width).toBeCloseTo(width <= 1100 ? 1.23 : 1.38, 2);
      expect(projects.x + projects.width).toBeCloseTo(stack.x + stack.width, 1);
    } else {
      expect(projects.y).toBeGreaterThan(articles.y + articles.height);
      for (const section of [stack, projects, focus]) {
        expect(section.x).toBe(articles.x);
        expect(section.width).toBe(articles.width);
      }
    }
    for (const heading of await page.locator(".cty-balance h3").all()) {
      expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    }
    if ([390, 1440].includes(width)) {
      const filename = `home-${width}-light.png`;
      await page.screenshot({ path: process.env.UI_SCREENSHOT_DIR ? path.join(process.env.UI_SCREENSHOT_DIR, filename) : testInfo.outputPath(filename), fullPage: true });
    }
  }
  expect(errors).toEqual([]);
});

test("home links to the capability map and project archive", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "能力地图" }).click();
  await expect(page).toHaveURL(/\/stack$/);
  await expect(page.getByRole("heading", { level: 1, name: "能力地图" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("region", { name: "代表项目" }).getByRole("link", { name: "全部项目" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator("main h1")).toBeVisible();
});

test("article, project and about archives share the visual system without overflow", async ({ page }, testInfo) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1080 });
    for (const route of ["articles", "projects", "about"]) {
      await page.goto(`/${route}`);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const filename = `${route}-${width}-light.png`;
      await page.screenshot({ path: process.env.UI_SCREENSHOT_DIR ? path.join(process.env.UI_SCREENSHOT_DIR, filename) : testInfo.outputPath(filename), fullPage: true });
    }
  }
});
