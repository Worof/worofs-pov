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

test("every link in the menu goes where it says", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const name of ["About", "Work", "Creative", "Life", "Tools", "Blog", "Newsletter", "Home"]) {
    if (isMobile) await page.getByRole("button", { name: "Menu" }).tap();
    const link = page.getByRole("navigation", { name: "Main", includeHidden: true }).getByRole("link", { name, exact: true, includeHidden: true });
    const href = await link.getAttribute("href");
    if (!href?.startsWith("/")) continue; // the newsletter opens Brevo in a new tab
    await link.click();
    await expect(page).toHaveURL(new RegExp(`:\\d+${href}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
  }
});

for (const path of ["/", "/work", "/work/hadota", "/creative", "/tools", "/life", "/pov", "/pov/market-before-product", "/work/kwefi", "/work/apexstallion", "/about"]) {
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

for (const path of ["/nowhere", "/work/nowhere", "/a/b/c"]) {
  test(`${path} is missing, politely`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Out of frame" })).toBeVisible();
    await expect(page.locator("footer")).toHaveCount(1);
  });
}

/** The page hides what runs off the side, so asking whether it scrolls sideways isn't enough: every element has to be measured. */
for (const [width, height] of [[320, 568], [375, 667], [844, 390], [820, 1180], [1180, 820], [1920, 1080]] as const) {
  test(`nothing is cut off or overlapping at ${width} × ${height}`, async ({ browser, isMobile }) => {
    test.skip(isMobile, "sets its own sizes");
    const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000 })).newPage();
    for (const path of ["/", "/about", "/work", "/work/gulf-arabic", "/creative", "/life", "/tools", "/pov", "/pov/ai-wont-fix-your-workflow", "/work/kwefi", "/work/apexstallion"]) {
      await page.goto(path);
      const cut = await page.evaluate(() => {
        const wide = document.documentElement.clientWidth;
        return [...document.querySelectorAll("h1, h2, h3, p, li, img, input, button, a.btn, main [aria-hidden] > i, main [aria-hidden] > b")].filter((el) => {
          const r = el.getBoundingClientRect();
          // Strips move on purpose, phone screenshots scroll, and the painting is cropped by design.
          return r.width > 1 && !el.closest('[class*="track"], [data-phones], [class*="world"], [class*="trap"]') && (r.left < -1 || r.right > wide + 1);
        }).map((el) => `${el.tagName} ${el.textContent?.slice(0, 40)}`);
      });
      expect(cut, path).toEqual([]);
    }
    await page.goto("/about");
    const her = (await page.getByRole("img", { name: /Illustration of Worof/ }).boundingBox())!, story = (await page.getByRole("heading", { name: "How I got here" }).boundingBox())!;
    expect(her.y + her.height <= story.y || her.x + her.width <= story.x).toBe(true);
    await page.context().close();
  });
}

test("sound is off until asked for, and remembered", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Sound" });
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("link", { name: /Press start/ }).click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await page.goto("/tools");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
});

test("everything that enters with an animation ends up visible", async ({ page }) => {
  for (const path of ["/", "/about", "/tools", "/life", "/work/kwefi"]) {
    await page.goto(path);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } });
    await expect(page.locator("[data-fx]:not([data-seen])")).toHaveCount(0);
  }
});

test("works with reduced motion", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).or(page.getByRole("button", { name: "Menu" })).first().waitFor();
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "How I got here" })).toHaveCSS("opacity", "1");
  await page.goto("/");
  for (const canvas of await page.locator("main canvas").all()) await expect(canvas).toHaveCSS("opacity", "0");
});

test("every newsletter button opens the Brevo form", async ({ page, request }) => {
  const form = /^https:\/\/622a8f3e\.sibforms\.com\/serve\//;
  for (const [path, name] of [["/", "Subscribe"], ["/pov", "Subscribe"], ["/pov/market-before-product", "اشترك"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute("href", form);
    await expect(page.locator("footer").getByRole("link", { name: "Newsletter" })).toHaveAttribute("href", form);
  }
  const old = await request.get("/newsletter", { maxRedirects: 0 });
  expect(old.status()).toBe(307);
  expect(old.headers().location).toMatch(form);
});
