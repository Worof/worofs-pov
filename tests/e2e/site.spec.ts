import { expect, test, type Page } from "@playwright/test";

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
  // On a wide screen her name on the left is the way home, so the menu leaves it out.
  for (const name of ["About", "Work with me", "Work", "Creative", "Life", "Tools", "Blog", ...(isMobile ? ["Home"] : [])]) {
    if (isMobile) await page.getByRole("button", { name: "Menu" }).tap();
    const link = page.getByRole("navigation", { name: "Main", includeHidden: true }).getByRole("link", { name, exact: true, includeHidden: true });
    const href = await link.getAttribute("href");
    await link.click();
    await expect(page).toHaveURL(new RegExp(`:\\d+${href}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
  }
});

for (const path of ["/", "/work", "/work/hadota", "/creative", "/gallery", "/ar/gallery", "/tools", "/life", "/pov", "/pov/market-before-product", "/pov/chatgpt-industry-researcher", "/pov/tiktok-ai-customer-journey", "/pov/spotify-saktak-khadra", "/work/kwefi", "/work/apexstallion", "/work/muzdan-films", "/work/youtube-audit", "/about", "/services", "/ar", "/ar/about", "/ar/services", "/ar/work", "/ar/creative", "/ar/life", "/ar/tools", "/ar/pov", "/ar/work/muzdan-films", "/ar/work/hadota"]) {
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

for (const path of ["/nowhere", "/work/nowhere", "/a/b/c", "/ar/nowhere"]) {
  test(`${path} is missing, politely`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: path.startsWith("/ar") ? "خارج الكادر" : "Out of frame" })).toBeVisible();
    await expect(page.locator("footer")).toHaveCount(1);
  });
}

/** The page hides what runs off the side, so asking whether it scrolls sideways isn't enough: every element has to be measured. */
for (const [width, height] of [[320, 568], [375, 667], [844, 390], [820, 1180], [1180, 820], [1920, 1080]] as const) {
  test(`nothing is cut off or overlapping at ${width} × ${height}`, async ({ browser, isMobile }) => {
    test.skip(isMobile, "sets its own sizes");
    const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000 })).newPage();
    for (const path of ["/", "/about", "/work", "/work/gulf-arabic", "/creative", "/gallery", "/life", "/tools", "/pov", "/pov/ai-wont-fix-your-workflow", "/work/kwefi", "/work/apexstallion", "/services", "/ar", "/ar/about", "/ar/services", "/ar/work", "/ar/creative", "/ar/tools", "/ar/work/muzdan-films"]) {
      await page.goto(path);
      const cut = await page.evaluate(() => {
        const wide = document.documentElement.clientWidth;
        return [...document.querySelectorAll("h1, h2, h3, p, li, img, input, button, a.btn, main [aria-hidden] > i, main [aria-hidden] > b")].filter((el) => {
          const r = el.getBoundingClientRect();
          // Strips move on purpose, phone screenshots and sets of pieces scroll, and the painting is cropped by design.
          return r.width > 1 && !el.closest('[class*="track"], [data-phones], [data-swipe], [class*="world"], [class*="trap"]') && (r.left < -1 || r.right > wide + 1);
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

test("a prompt can be copied whole", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "the clipboard can only be read on desktop here");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/pov/chatgpt-industry-researcher");
  await page.getByRole("button", { name: "انسخ" }).first().click();
  await expect(page.getByRole("button", { name: "اتنسخ!" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^Act as my Personal Industry Intelligence Researcher[^]*no metric or outcome has been invented\.$/);
});

test("she never stands on the section below her", async ({ page, isMobile }) => {
  test.skip(isMobile, "sets its own sizes");
  for (const [width, height] of [[1280, 600], [1366, 768], [1536, 730], [1024, 768], [820, 1180]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/about");
    const lowest = await page.evaluate(async () => {
      const her = document.querySelector('[aria-label^="Illustration of Worof"]')!, next = [...document.querySelectorAll("h2")].find((h) => h.textContent === "Certifications")!;
      let worst = -Infinity;
      for (let y = 0; y < document.body.scrollHeight; y += 80) { scrollTo(0, y); await new Promise(requestAnimationFrame); worst = Math.max(worst, her.getBoundingClientRect().bottom - next.getBoundingClientRect().top); }
      return worst;
    });
    expect(lowest, `${width} × ${height}`).toBeLessThan(-30);
  }
});

test("the certificate map can be sailed, by hand and by itself", async ({ page }) => {
  await page.goto("/about");
  const map = page.locator("#certifications"), first = map.getByRole("radio", { name: /^Level 1:/ });
  await first.click();
  await expect(first).toBeChecked();
  await expect(map.getByText("Level 1 cleared")).toBeVisible();
  await first.press("ArrowRight");
  await expect(map.getByRole("radio", { name: /^Level 2:/ })).toBeFocused();
  await expect(map.getByRole("link", { name: /^Verify/ })).toHaveAttribute("href", /^https:/);
  await map.getByRole("button", { name: "Sail the whole way" }).click();
  await expect(map.getByRole("heading", { name: "Still trying" })).toBeVisible({ timeout: 25_000 });
  await expect(map.getByRole("radio", { name: /still loading/ })).toBeInViewport();
  await map.getByRole("button", { name: "Yes", exact: true }).click();
  await expect(map.getByText("Good. Same here.")).toBeVisible();
});

test("the home page counts what the Work and Creative pages really show", async ({ page }) => {
  await page.goto("/");
  const count = async (name: RegExp) => Number((await page.getByRole("link", { name }).textContent())?.match(/\d+/)?.[0]);
  const built = await count(/coding projects/), made = await count(/creative ones/);
  await page.goto("/work");
  await expect(page.getByRole("button", { name: /^Everything/ })).toContainText(String(built));
  await page.goto("/creative");
  expect(await page.locator("article").count()).toBe(made);
});

test("the header turns the page into Arabic and back, without losing your place", async ({ page }) => {
  await page.goto("/services?from=test");
  await page.getByRole("link", { name: "عربي" }).click();
  await expect(page).toHaveURL(/\/ar\/services\?from=test$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.locator("footer").getByRole("link", { name: "المشاريع" }).click();
  await expect(page).toHaveURL(/\/ar\/work$/);
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/:\d+\/work$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("the services page leads to a call and an email", async ({ page }) => {
  await page.goto("/services");
  await expect(page.getByRole("link", { name: /^Book a 45-minute call/ }).first()).toHaveAttribute("href", /^https:\/\/calendly\.com\//);
  await expect(page.getByRole("link", { name: /^Ask about this/ }).first()).toHaveAttribute("href", /^mailto:.+subject=/);
});

test("Write to me opens a pop-up that fits, checks what is typed, and closes", async ({ page }) => {
  for (const path of ["/about", "/ar/services"]) {
    await page.goto(path);
    await page.getByRole("link", { name: path === "/about" ? "Write to me" : "راسلني", exact: true }).first().click();
    const box = page.getByRole("dialog");
    await expect(box).toBeVisible();
    expect(await box.evaluate((d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && d.scrollWidth <= d.clientWidth; })).toBe(true);
    await box.locator("form button").click();
    await expect(box.locator("form")).toBeVisible(); // empty: nothing is sent
    await page.keyboard.press("Escape");
    await expect(box).toBeHidden();
  }
});

test("a carousel can be stepped through to its last slide", async ({ page }) => {
  await page.goto("/pov/levis-still-handmade");
  const carousel = page.getByRole("region", { name: /^Swipe through it/ });
  await expect(carousel.getByText("1 / 5")).toBeVisible();
  await expect(carousel.getByRole("button", { name: "Previous" })).toBeDisabled();
  await carousel.getByRole("button", { name: "Next" }).click();
  await expect(carousel.getByText("2 / 5")).toBeVisible();
  await carousel.getByRole("list").evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  await expect(carousel.getByText("5 / 5")).toBeVisible();
  await expect(carousel.getByRole("button", { name: "Next" })).toBeDisabled();
});

test("an essay from another site shows a part and leads to the rest", async ({ page }) => {
  await page.goto("/pov");
  await page.getByRole("link", { name: /Between Stations/ }).click();
  await expect(page.getByText("no longer who you used to be")).toBeVisible();
  await expect(page.getByRole("link", { name: "Read the full blog" })).toHaveAttribute("href", "https://sugarfreetalks.blogspot.com/2026/09/between-stations.html");
});

test("the painting moves on the home page, can be stopped, and leads to the film", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const clip = page.locator("#painting");
  await clip.scrollIntoViewIfNeeded();
  await clip.getByRole("button", { name: "Pause" }).click();
  await expect(clip.getByRole("button", { name: "Play" })).toBeVisible();
  await clip.getByRole("link", { name: "Watch it with sound" }).click();
  await expect(page.locator("video[controls]")).toBeVisible();
});

const talk = async (page: Page, name: string | RegExp) => { await page.getByRole("button", { name }).click(); return page.getByRole("dialog"); };

test("the assistant answers, keeps the conversation between pages, and closes", async ({ page, isMobile }) => {
  await page.goto("/");
  let chat = await talk(page, "Ask my assistant");
  await chat.getByRole("button", { name: "What can Worof do for me?" }).click();
  await expect(chat.getByRole("link", { name: "Copywriter" })).toBeVisible();
  expect(await chat.evaluate((d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1 && d.scrollWidth <= d.clientWidth; })).toBe(true);
  await chat.getByRole("link", { name: "Copywriter" }).click();
  await expect(page).toHaveURL(/\/services#copywriter$/);
  if (isMobile) { await expect(page.getByRole("dialog")).toHaveCount(0); chat = await talk(page, "Ask my assistant"); }
  await expect(chat.getByText("What can Worof do for me?")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask my assistant" })).toBeFocused();
});

test("the assistant writes an email that only goes when the visitor sends it", async ({ page }) => {
  let sent: unknown = null;
  await page.route("**/api/message", async (route) => { sent = route.request().postDataJSON(); await route.fulfill({ status: 204 }); });
  await page.goto("/about");
  const chat = await talk(page, "Ask my assistant");
  await chat.getByRole("textbox").fill("I have a small candle shop and I don't know which customers come back");
  await page.keyboard.press("Enter");
  const card = chat.getByRole("form", { name: "Your email to me" });
  await expect(card.getByLabel("Your message")).toHaveValue(/candle shop/);
  await expect(chat.getByRole("link", { name: "Book a 45-minute call" })).toHaveAttribute("href", /calendly/);
  await card.getByRole("button", { name: "Send" }).click();
  expect(sent).toBeNull(); // no name and no address yet
  await card.getByLabel("Your name").fill("Sara");
  await card.getByLabel("Your email").fill("sara@example.com");
  await card.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByText("It’s on its way")).toBeVisible();
  expect(sent).toMatchObject({ name: "Sara", email: "sara@example.com", about: "Marketing data scientist" });
});

test("the assistant speaks Arabic, and gives the question back when something fails", async ({ page }) => {
  await page.goto("/ar/work");
  const chat = await talk(page, "اسأل مساعدي");
  await page.route("**/api/assistant", (route) => route.abort());
  await chat.getByRole("textbox").fill("ما خدماتها؟");
  await page.keyboard.press("Enter");
  await expect(chat.getByRole("alert")).toBeVisible();
  await expect(chat.getByRole("textbox")).toHaveValue("ما خدماتها؟");
  await page.unroute("**/api/assistant");
  await page.keyboard.press("Enter");
  await expect(chat.getByRole("link", { name: "كاتبة إعلانية" })).toHaveAttribute("href", "/ar/services#copywriter");
});

test("the gallery: walking, looking closer, and the list", async ({ page }) => {
  await page.goto("/gallery");
  await expect(page.locator("[data-ready]")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Walk the Corniche with me" })).toBeVisible();
  await page.getByRole("button", { name: "Next picture" }).click();
  await expect(page.getByRole("heading", { name: "Fisherman in the mist" })).toBeVisible();
  await page.getByRole("slider", { name: "Your place on the walk" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "An exoskeleton that runs" })).toBeVisible();
  await page.getByRole("button", { name: "Look closer", exact: true }).click();
  await expect(page.getByRole("button", { name: "Step back" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Look closer", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "List" }).click();
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("img") }).filter({ has: page.getByRole("heading", { level: 2 }) })).toHaveCount(18);
  await page.getByRole("button", { name: "Walk", exact: true }).click();
  await expect(page.locator("[data-ready]")).toBeVisible();
  await page.getByRole("button", { name: "Next picture" }).click();
  await page.getByRole("link", { name: "See the story" }).click();
  await expect(page).toHaveURL(/\/creative#photos$/);
});

test("Play on the home scene opens the walk, and everything in it can be found", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Press start/ })).toBeVisible();
  await page.getByRole("link", { name: "Play the walk" }).click();
  await expect(page).toHaveURL(/\/gallery$/);
  await expect(page.locator("[data-ready]")).toBeVisible();
  const game = page.getByRole("group", { name: "Things to try" });
  await game.getByRole("button", { name: "Pet the cat" }).click();
  await expect(game.getByRole("button", { name: "Pet the cat (done)" })).toBeVisible();
  await game.getByRole("button", { name: "Send off a felucca" }).click();
  await game.getByRole("button", { name: "Switch a lamp" }).click();
  for (const title of ["Fisherman in the mist", "An exoskeleton that runs"]) {
    await page.getByRole("button", { name: "Next picture" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.getByRole("button", { name: "Look closer", exact: true }).click();
    await page.getByRole("button", { name: "Step back" }).click();
  }
  await page.getByRole("button", { name: "Next picture" }).click();
  await expect(page.getByRole("heading", { name: "An exoskeleton that runs" })).toBeHidden();
  await page.getByRole("button", { name: "Look closer", exact: true }).click();
  await page.getByRole("button", { name: "Step back" }).click();
  await expect(game.getByRole("button", { name: "Look closer at three pictures (done)" })).toBeVisible();
  await game.getByRole("button", { name: "Walk to the end" }).click();
  await expect(game.getByRole("status", { includeHidden: true })).toHaveText("All found!", { timeout: 15_000 });
});

test("the gallery is a list where the walk can’t be drawn", async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto("/gallery");
  await expect(page.getByRole("link", { name: "My acrylic painting" })).toBeVisible();
  await expect(page.getByRole("button", { name: "List" })).toHaveCount(0);
});
