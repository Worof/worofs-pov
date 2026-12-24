import { expect, test } from "@playwright/test";

test("the laptop shows projects, then opens them", async ({ page, isMobile }) => {
  await page.goto("/");
  const laptop = page.getByRole("link", { name: "Laptop: my projects" });
  if (isMobile) await laptop.tap();
  else await laptop.hover();
  await expect(page.getByRole("heading", { name: "Open on my laptop" })).toBeVisible();
  await page.getByRole("link", { name: /^Data science/ }).click();
  await expect(page).toHaveURL(/\/work\?show=data/);
  await expect(page.getByRole("button", { name: /Data science/ })).toHaveAttribute("aria-pressed", "true");
});

test("the light switch brings the sunset, and it stays that way", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).tap();
  await page.getByRole("button", { name: "Switch to night" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-light", "night");
  await page.goto("/about");
  await expect(page.locator("html")).toHaveAttribute("data-light", "night");
});

for (const path of ["/", "/work", "/work/hadota", "/creative", "/tools", "/life", "/pov", "/pov/market-before-product", "/about"]) {
  test(`${path} loads without errors or sideways scrolling`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("works with reduced motion", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).or(page.getByRole("button", { name: "Menu" })).first().waitFor();
  for (const canvas of await page.locator("canvas").all()) await expect(canvas).toHaveCSS("opacity", "0");
});
