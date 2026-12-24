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
  await page.getByRole("button", { name: "Publish" }).click();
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
  await page.getByLabel("Creative").check();
  await page.getByLabel("Upload images").setInputFiles("public/photos/iron-bridge.webp");
  await page.getByLabel("Describe the image").fill("A bridge");

  // Unsaved work survives a reload.
  await page.reload();
  await expect(page.getByLabel("Title")).toHaveValue("Test River");

  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved. Only you can see it.")).toBeVisible();
  expect(await (await page.request.get("/work/test-river")).text()).toContain("Out of frame");

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("heading", { name: "Test River", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Back to editing" }).click();

  await publish(page);
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/work");
  await visitor.getByRole("link", { name: /Test River/ }).click();
  await expect(visitor.getByRole("heading", { name: "Test River", level: 1 })).toBeVisible();
  await expect(visitor.getByAltText("A bridge")).toBeAttached();

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("Test River is deleted.")).toBeVisible();
  expect(await (await page.request.get("/work/test-river")).text()).toContain("Out of frame");
});

test("a page, its section, an Arabic post and a logo all reach the site", async ({ page, isMobile }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  await signIn(page);
  await page.goto("/studio#page/new");
  await page.getByLabel("Title", { exact: false }).first().fill("Talks");
  await page.getByLabel("Name in the menu").fill("Talks");
  await page.getByLabel("Show in the menu").check();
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
  await visitor.getByRole("link", { name: /تجربة/ }).click();
  await expect(visitor.locator("article")).toHaveAttribute("dir", "rtl");
  await visitor.goto("/work/muzdan");
  await expect(visitor.getByAltText("مُزدان")).toBeAttached();

  await page.goto("/studio#project");
  const first = page.getByRole("main").getByRole("listitem").first();
  await expect(first).toContainText("Hadota");
  await page.getByRole("button", { name: "Move Fahman up" }).click();
  await expect(first).toContainText("Fahman");
});

test("a visitor subscribes, and only the studio shows it", async ({ page, isMobile, request }) => {
  const email = `reader-${isMobile ? "phone" : "desktop"}@example.com`;
  await page.goto("/pov/market-before-product");
  await page.getByLabel("إيميلك").fill("reader@");
  await page.getByRole("button", { name: "اشترك" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "مش مظبوط" })).toBeVisible();
  await page.getByLabel("إيميلك").fill(email);
  await page.getByRole("button", { name: "اشترك" }).click();
  await expect(page.getByRole("heading", { name: "تم الاشتراك!" })).toBeVisible();
  for (const path of ["/", "/pov"]) { await page.goto(path); await expect(page.getByRole("button", { name: "Subscribe" })).toBeVisible(); }
  expect((await request.post("/api/subscribe", { data: { email: "bot@example.com", website: "spam" } })).status()).toBe(204);
  expect((await request.post("/api/subscribe", { data: { email: "nope" } })).status()).toBe(422);

  await signIn(page);
  await page.getByRole("link", { name: "Subscribers" }).click();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("bot@example.com")).toHaveCount(0);
  await page.getByRole("button", { name: `Remove ${email}` }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await expect(page.getByText(email)).toHaveCount(0);
});

test("the studio fits a phone", async ({ page }) => {
  await signIn(page);
  for (const at of ["project", "settings", "post/new", "subscribers"]) {
    await page.goto(`/studio#${at}`);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
