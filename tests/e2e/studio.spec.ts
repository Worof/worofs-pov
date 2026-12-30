import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

async function signIn(page: Page) {
  await page.goto("/studio");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
}
const publish = async (page: Page) => {
  await page.getByRole("button", { name: /^(Publish|Save changes)$/ }).click();
  await expect(page.getByText("Published. It’s on the site now.")).toBeVisible();
};

test("stays shut without the right password, and offers no way to sign up", async ({ page, request }) => {
  await page.goto("/studio");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill("a guess");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "don’t match" })).toBeVisible();
  await expect(page.getByText(/sign up|create account/i)).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Studio" })).toHaveCount(0);
  expect((await request.post("/api/refresh")).status()).toBe(401);
  expect((await request.post("/api/refresh", { headers: { authorization: "Bearer nonsense" } })).status()).toBe(403);
});

test("a new project goes from draft to live to gone, without touching code", async ({ page, isMobile }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  await signIn(page);
  await expect(page.getByRole("link", { name: /^Hadota/ })).toBeVisible();
  await page.getByRole("link", { name: "New project" }).click();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Title is empty." })).toBeVisible();
  await page.getByLabel("Title").fill("Test River");
  await page.getByLabel("What it is").fill("A test");
  await page.getByLabel("Summary").fill("Made by a test.");
  await page.getByLabel("Tools and systems").check();
  await page.getByLabel("Upload images or a PDF").first().setInputFiles("public/photos/iron-bridge.webp");
  await page.getByLabel("Describe the image").fill("A bridge");

  // Unsaved work survives a reload.
  await page.reload();
  await expect(page.getByLabel("Title").first()).toHaveValue("Test River");

  // The same project, in Arabic.
  await page.locator("summary", { hasText: "In Arabic" }).click();
  const titleInArabic = page.locator('details input[lang="ar"]').first();
  await titleInArabic.fill("نهر التجربة");

  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved. Only you can see it.")).toBeVisible();
  expect((await page.request.get("/work/test-river")).status()).toBe(404);

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("heading", { name: "Test River", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Back to editing" }).click();

  await publish(page);
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/ar/work/test-river");
  await expect(visitor.getByRole("heading", { name: "نهر التجربة", level: 1 })).toBeVisible();
  await visitor.goto("/work");
  await visitor.getByRole("link", { name: /Test River/ }).click();
  await expect(visitor.getByRole("heading", { name: "Test River", level: 1 })).toBeVisible();
  await expect(visitor.getByAltText("A bridge")).toBeAttached();

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("Test River is deleted.")).toBeVisible();
  expect((await page.request.get("/work/test-river")).status()).toBe(404);
});

test("a page, its section, an Arabic post and a logo all reach the site", async ({ page, isMobile }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  await signIn(page);
  await page.goto("/studio#page/new");
  await page.getByLabel("Title", { exact: false }).first().fill("Talks");
  await page.getByLabel("Short name").fill("Talks");
  await publish(page);
  await page.goto("/studio#header");
  await page.getByLabel("Add one of your pages to the menu").selectOption({ label: "Talks" });
  await publish(page);

  await page.goto("/studio#section/new");
  await page.getByLabel(/^Page/).selectOption({ label: "Talks" });
  await page.getByLabel("Title").fill("First talk");
  await page.getByLabel("Text", { exact: true }).fill("Hello **river**");
  await publish(page);

  await page.goto("/studio#post/new");
  await page.getByLabel(/^Title required/).fill("تجربة");
  await page.getByLabel("Short introduction").fill("مقدمة");
  await page.getByLabel(/^Text/).fill("## عنوان\n\nكلام");
  await publish(page);

  await page.goto("/studio#brand");
  await page.getByRole("link", { name: "مُزدان" }).click();
  await page.getByLabel("Replace image").setInputFiles("public/logos/kwefi.webp");
  await expect(page.getByRole("button", { name: "Save changes" })).toBeEnabled();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Published. It’s on the site now.")).toBeVisible();

  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/");
  await visitor.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Talks" }).click();
  await expect(visitor.getByRole("heading", { name: "First talk" })).toBeVisible();
  await expect(visitor.locator("strong", { hasText: "river" })).toBeVisible();
  await visitor.goto("/pov");
  await visitor.getByRole("link", { name: /تجربة مقدمة/ }).click();
  await expect(visitor.locator("article")).toHaveAttribute("dir", "rtl");
  await visitor.goto("/work/muzdan");
  await expect(visitor.getByAltText("مُزدان")).toBeAttached();

  await page.goto("/studio#project");
  const first = page.getByRole("main").getByRole("listitem").first();
  await expect(first).toContainText("Hadota");
  await page.getByRole("button", { name: /^Move Fahman\./ }).press("ArrowUp");
  await expect(first).toContainText("Fahman");
});

test("a blog section can be added, filled and deleted without losing its post", async ({ page, isMobile }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  await signIn(page);
  await page.goto("/studio#shelf/new");
  await page.getByLabel(/^Title/).fill("River notes");
  await publish(page);
  await page.goto("/studio#post/new");
  await page.getByLabel(/^Title required/).fill("On water");
  await page.getByLabel("Language").selectOption("en");
  await page.getByLabel("Blog section").selectOption({ label: "River notes" });
  await page.getByLabel("Short introduction").fill("Short.");
  await page.getByLabel(/^Text/).fill("Water.");
  await page.getByLabel("Upload a PDF").setInputFiles({ name: "paper.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(page.getByRole("link", { name: "paper.pdf" })).toBeVisible();
  // A carousel comes in as one PDF and leaves as slides.
  await page.getByLabel("Upload images or a PDF").setInputFiles("tests/fixtures/two-slides.pdf");
  await expect(page.getByLabel("Describe the image").nth(1)).toHaveValue("Second slide");
  await publish(page);
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/pov");
  await expect(visitor.getByRole("region", { name: "River notes" }).getByRole("link", { name: /On water/ })).toBeVisible();
  await visitor.goto("/pov/on-water");
  await expect(visitor.getByRole("link", { name: "Open the paper (PDF)" })).toBeVisible();
  await expect(visitor.getByRole("img", { name: "First slide" })).toBeVisible();
  await page.goto("/studio#shelf");
  await page.getByRole("link", { name: "River notes" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete blog section" }).click();
  await expect(page.getByText("River notes is deleted.")).toBeVisible();
  await visitor.goto("/pov");
  await expect(visitor.getByRole("region", { name: "More posts" }).getByRole("link", { name: /On water/ })).toBeVisible();
});

test("the studio fits a phone", async ({ page }) => {
  await signIn(page);
  for (const at of ["project", "settings", "post/new", "certificate/new"]) {
    await page.goto(`/studio#${at}`);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

/** Drags a grip with a real mouse, a little at a time. */
async function dragTo(page: Page, grip: RegExp | string, y: (box: { y: number; height: number }) => number, over: string) {
  const from = page.getByRole("button", { name: grip });
  // Clear of the save bar at the bottom.
  await from.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const a = (await from.boundingBox())!, b = (await page.getByRole("button", { name: over }).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, y(b), { steps: 12 });
  await page.waitForTimeout(250);
  await page.mouse.up();
}

test("the header, the hero, the order of a page and the small texts can all be changed", async ({ page, isMobile }) => {
  test.skip(isMobile, "covered on the desktop");
  test.setTimeout(90_000);
  await signIn(page);

  // Header: Blog goes above About, and gets a new name.
  await page.goto("/studio#header");
  await dragTo(page, /^Move Blog\./, (b) => b.y, "Move About.");
  await page.locator('input[value="Blog"]').first().fill("Notebook");
  await publish(page);
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/");
  await expect(visitor.getByRole("navigation", { name: "Main" }).getByRole("link").first()).toHaveText("Notebook");
  await expect(visitor.locator("footer").getByRole("link", { name: "Notebook" })).toHaveAttribute("href", "/pov");

  // Home: the names move above the story, and the film is hidden. The arrow keys do the same as dragging.
  await page.goto("/studio#page");
  await page.getByRole("link", { name: /^Home/ }).click();
  await dragTo(page, /^Move Names you worked with/, (b) => b.y, "Move Your story in short.");
  await page.getByRole("button", { name: /^Move The latest newsletter issue/ }).press("ArrowUp");
  await page.getByRole("checkbox", { name: "Show Moving film of photos" }).uncheck();
  await publish(page);
  await visitor.reload();
  const titles = await visitor.locator("main h2").allTextContents();
  expect(titles.indexOf("Names I’ve worked with")).toBe(0);
  await expect(visitor.getByRole("region", { name: "Photos and screens" })).toHaveCount(0);

  // Hero: the title and the laptop are dragged to a new place.
  await page.goto("/studio#hero");
  const title = page.getByRole("button", { name: "Move the title" }), before = (await title.boundingBox())!;
  await page.mouse.move(before.x + 20, before.y + 10);
  await page.mouse.down();
  await page.mouse.move(before.x - 80, before.y + 60, { steps: 6 });
  await page.mouse.up();
  const after = (await title.boundingBox())!;
  expect(Math.abs(after.x - before.x + 100)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y - 50)).toBeLessThan(2);
  const laptop = page.getByRole("button", { name: /^Move Open on my laptop/ });
  await laptop.press("ArrowRight");
  await page.getByLabel("Line under it").first().fill("Made by the river.");
  await publish(page);
  await visitor.reload();
  await expect(visitor.getByText("Made by the river.").first()).toBeVisible();
  await expect(visitor.locator('main a[href="/work"]').first()).toHaveAttribute("style", /left: ?8\.852%/);

  // Words: one text, in both languages.
  await page.goto("/studio#words");
  await page.getByLabel("Find a text").fill("start with these");
  await page.getByLabel("Start with these, English").fill("Open these first");
  await page.locator('textarea[lang="ar"], input[lang="ar"]').first().fill("افتح هذه أولًا");
  await publish(page);
  await visitor.reload();
  await expect(visitor.getByRole("heading", { name: "Open these first" })).toBeAttached();
  await visitor.goto("/ar");
  await expect(visitor.getByRole("heading", { name: "افتح هذه أولًا" })).toBeAttached();

  // The other tests look for the usual name.
  await page.goto("/studio#header");
  await page.locator('input[value="Notebook"]').first().fill("Blog");
  await publish(page);
});

test("a message from the pop-up reaches the studio", async ({ page, isMobile }) => {
  test.skip(isMobile, "the pop-up itself is tested on both");
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/services");
  await visitor.getByRole("link", { name: /^Ask about this ?: Copywriter/ }).click();
  await visitor.getByLabel("Your name").fill("Sara");
  await visitor.getByLabel("Your email").fill("sara@example.com");
  await visitor.getByLabel("Your message").fill("Can you write for our blog?");
  await visitor.getByRole("button", { name: "Send" }).click();
  await expect(visitor.getByRole("heading", { name: "It’s on its way" })).toBeVisible();
  await signIn(page);
  await expect(page.getByRole("link", { name: "Messages 1 new" })).toBeVisible();
  await page.goto("/studio#messages");
  await expect(page.getByText("Can you write for our blog?")).toBeVisible();
  await expect(page.getByText("About: Copywriter")).toBeVisible();
  await page.getByRole("button", { name: "Send me a test email" }).click();
  await expect(page.getByText(/BREVO_API_KEY|Brevo refused it/)).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByText("No messages yet.")).toBeVisible();
});
