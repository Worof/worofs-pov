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
  await publish(page);
  const visitor = await page.context().browser()!.newPage();
  await visitor.goto("/pov");
  await expect(visitor.getByRole("region", { name: "River notes" }).getByRole("link", { name: /On water/ })).toBeVisible();
  await visitor.goto("/pov/on-water");
  await expect(visitor.getByRole("link", { name: "Open the paper (PDF)" })).toBeVisible();
  await page.goto("/studio#shelf");
  await page.getByRole("link", { name: "River notes" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete blog section" }).click();
  await expect(page.getByText("River notes is deleted.")).toBeVisible();
  await visitor.goto("/pov");
  await expect(visitor.getByRole("region", { name: "More posts" }).getByRole("link", { name: /On water/ })).toBeVisible();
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
  await page.getByRole("link", { name: "Newsletter", exact: true }).click();
  await page.getByRole("link", { name: /^Contacts/ }).click();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("bot@example.com")).toHaveCount(0);
  await page.getByRole("button", { name: `Edit ${email}` }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(page.getByText(`${email} is deleted.`)).toBeVisible();
  await expect(page.getByRole("button", { name: `Edit ${email}` })).toHaveCount(0);
});

test("the newsletter: import, write, test, send, read, click, leave", async ({ page, isMobile, request }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  test.slow();
  const outbox = async () => (await (await request.get("http://localhost:54399/brevo/outbox")).json()) as { to: { email: string }[]; subject: string; htmlContent: string; headers: Record<string, string> }[];
  expect((await request.post("/api/newsletter", { data: { action: "state" } })).status()).toBe(401);
  await signIn(page);

  await page.goto("/studio#newsletter/contacts");
  await page.getByRole("button", { name: "Add or import" }).click();
  await page.getByLabel("Choose a CSV file").setInputFiles({ name: "brevo.csv", mimeType: "text/csv", buffer: Buffer.from("EMAIL;FIRSTNAME;EMAIL_BLACKLISTED\nmona@example.com;Mona;false\nahmed@example.com;;false\nbounce@example.com;;false\nleft@example.com;;true\nbroken;;false\n") });
  await expect(page.getByText("3 new")).toBeVisible();
  await expect(page.getByText(/1 without a readable address/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Add 4 contacts" })).toBeDisabled();
  await page.getByLabel("These people agreed to get my newsletter").check();
  await page.getByRole("button", { name: "Add 4 contacts" }).click();
  await expect(page.getByText("4 contacts added.")).toBeVisible();
  await expect(page.getByText("left@example.com")).toHaveCount(0); // only under Unsubscribed
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /^Export/ }).click()]);
  expect(file.suggestedFilename()).toBe("contacts.csv");

  await page.goto("/studio#newsletter/new");
  await page.getByLabel(/^Subject/).fill("Hello {{name|friend}}");
  await page.getByLabel("Preview line").fill("One idea");
  await page.getByLabel("Language").selectOption("en");
  await page.getByLabel(/^Text/).fill("Read [this](https://a.example/page).");
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Hello friend" })).toBeVisible();
  await page.getByRole("button", { name: "Back to editing" }).click();
  await page.getByRole("button", { name: "Send me a test" }).click();
  await expect(page.getByText("A test is on its way to worofyousef@gmail.com.")).toBeVisible();

  await page.getByRole("button", { name: "Send…" }).click();
  await page.getByRole("button", { name: /^Send to 3 people/ }).click();
  await expect(page.getByText("Everyone has it now.")).toBeVisible();
  await expect(page.getByText("1 failed", { exact: true })).toBeVisible();
  const sent = await outbox();
  expect(sent.map((m) => [m.to[0]!.email, m.subject])).toEqual(expect.arrayContaining([["mona@example.com", "Hello Mona"], ["ahmed@example.com", "Hello friend"]]));
  expect(sent.some((m) => m.to[0]!.email === "left@example.com")).toBe(false);

  // What the reader does.
  const mona = sent.find((m) => m.to[0]!.email === "mona@example.com")!;
  const url = (re: RegExp) => re.exec(mona.htmlContent)![1]!.replace(/&amp;/g, "&");
  expect((await request.get(url(/src="([^"]+open[^"]+)"/))).headers()["content-type"]).toBe("image/gif");
  const click = await request.get(url(/href="([^"]+click[^"]+)"/), { maxRedirects: 0 });
  expect(click.headers().location).toBe("https://a.example/page");
  expect((await request.get("/api/mail/click/00000000-0000-4000-8000-000000000000/1", { maxRedirects: 0 })).headers().location).toContain("/newsletter");
  const reader = await page.context().browser()!.newPage();
  await reader.goto("/newsletter");
  await reader.getByRole("link", { name: /Hello friend/ }).click();
  await expect(reader.frameLocator("iframe").getByText("Read this.")).toBeVisible();
  await reader.goto(url(/href="([^"]+unsubscribe[^"]+)"/));
  await reader.getByRole("button", { name: "Unsubscribe" }).click();
  await expect(reader.getByRole("heading", { name: "You’re off the list" })).toBeVisible();

  await page.reload();
  const people = page.getByRole("listitem").filter({ hasText: "mona@example.com" });
  await expect(people).toContainText("Unsubscribed");
  await expect(page.getByText("a.example/page")).toBeVisible();
  await page.goto("/studio#newsletter/contacts");
  await expect(page.getByRole("button", { name: "Edit ahmed@example.com" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit mona@example.com" })).toHaveCount(0);
});

test("an issue can be a file or pasted HTML", async ({ page, isMobile }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  await signIn(page);
  await page.goto("/studio#newsletter/new");
  await page.getByLabel(/^Text/).fill("Written first");
  const html = '<!doctype html><html lang="en"><head><title>From a file</title></head><body><h1 style="color:red">Designed</h1><p>Hi {{ name|friend }}</p><a href="{{ unsubscribe }}">Leave</a></body></html>';
  await page.getByLabel("Upload an HTML file").setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
  await expect(page.getByRole("alert").filter({ hasText: "isn’t an HTML file" })).toBeVisible();
  await page.getByLabel("Upload an HTML file").setInputFiles({ name: "issue.html", mimeType: "text/html", buffer: Buffer.from(html) });
  await expect(page.getByLabel(/^Subject/)).toHaveValue("From a file");
  await expect(page.getByLabel("HTML code")).toHaveValue(html);
  const live = page.frameLocator("iframe");
  await expect(live.getByRole("heading", { name: "Designed" })).toBeVisible();
  await page.getByLabel("HTML code").fill(html.replace("Designed", "Pasted"));
  await expect(live.getByRole("heading", { name: "Pasted" })).toBeVisible();
  await expect(live.getByText("Hi friend")).toBeVisible();
  await page.getByRole("button", { name: "Write it here" }).click();
  await expect(page.getByLabel(/^Text/)).toHaveValue("Written first");
  await page.getByRole("button", { name: "Paste HTML code" }).click();
  await expect(page.getByLabel("HTML code")).toHaveValue(/Pasted/);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("HTML code")).toHaveValue(/Pasted/);
});

test("an automation: draw it, rehearse it, turn it on, and it runs", async ({ page, isMobile, request }) => {
  test.skip(isMobile, "the desktop run covers the whole flow");
  test.slow();
  expect((await request.post("/api/automation", { data: { action: "state" } })).status()).toBe(401);
  await signIn(page);
  await page.goto("/studio#automation/new");
  await page.getByRole("button", { name: /^Welcome/ }).click();
  await page.getByLabel("Name of the automation").fill("Hello there");
  const cards = page.locator("main ol [draggable]");
  await expect(cards).toHaveCount(6);

  // Add a step, see what it lacks, take it back, bring it back, fill it in, move it.
  await page.getByRole("button", { name: "Add a step here" }).last().click();
  await page.getByRole("button", { name: /^Add a tag/ }).last().click();
  await expect(cards).toHaveCount(7);
  await expect(page.getByText("Say which tag.")).toBeVisible();
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("One step needs your attention before it can run.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(cards).toHaveCount(6);
  await page.getByRole("button", { name: "Redo" }).click();
  await cards.last().click();
  await page.getByRole("complementary", { name: "Details" }).getByLabel("Tag").fill("Greeted");
  await page.setViewportSize({ width: 1280, height: 1700 }); // both ends of the drag in view
  await cards.last().dragTo(page.getByRole("button", { name: "Add a step here" }).nth(1));
  await expect(cards.nth(1)).toContainText("Greeted");
  await cards.first().click();
  await page.getByRole("complementary", { name: "Details" }).getByLabel(/^Subject/).fill("Welcome {{name|friend}}");
  await page.getByRole("button", { name: "Send me a test" }).click();
  await expect(page.getByText("A test is on its way to worofyousef@gmail.com.")).toBeVisible();

  await page.getByRole("button", { name: "Rehearse" }).click();
  await expect(page.getByText("Wait for a reaction: They did", { exact: true })).toBeVisible();
  await page.getByLabel("With your emails, they").selectOption("nothing");
  await expect(page.getByText("Wait for a reaction: They didn’t")).toBeVisible();

  await page.getByRole("button", { name: "Rules" }).click();
  await page.getByLabel("Send emails from").selectOption("00:00");
  await page.getByLabel("until").selectOption("00:00");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("It’s on.")).toBeVisible();

  // Someone subscribes: the email leaves at once, and opening it moves them on.
  expect((await request.post("/api/subscribe", { data: { email: "layla@example.com", page: "/" } })).status()).toBe(204);
  const letter = async () => ((await (await request.get("http://localhost:54399/brevo/outbox")).json()) as { to: { email: string }[]; subject: string; htmlContent: string }[]).filter((m) => m.to[0]!.email === "layla@example.com");
  await expect.poll(async () => (await letter()).map((m) => m.subject)).toEqual(["Welcome friend"]);
  await page.getByRole("button", { name: "People" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "layla@example.com" })).toContainText("Wait for a reaction");
  await request.get(/src="([^"]+open[^"]+)"/.exec((await letter())[0]!.htmlContent)![1]!.replace(/&amp;/g, "&"));
  expect((await request.post("/api/automation/run")).status()).toBe(202);
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByText("1 entered, 1 inside now, 0 finished.")).toBeVisible();
  await page.goto("/studio#newsletter/contacts");
  await expect(page.getByRole("listitem").filter({ hasText: "layla@example.com" })).toContainText("reader");
  expect(await letter()).toHaveLength(1);

  await page.goto("/studio#automation");
  await page.getByRole("link", { name: /Hello there/ }).click();
  await page.getByRole("button", { name: "People" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Stopped by you")).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused. People inside wait")).toBeVisible();
  await page.getByRole("button", { name: "Rules" }).click();
  await page.getByRole("button", { name: "Delete this automation" }).click();
  await page.getByRole("button", { name: "Delete automation" }).click();
  await expect(page.getByText("None yet.")).toBeVisible();
});

test("the studio fits a phone", async ({ page }) => {
  await signIn(page);
  for (const at of ["project", "settings", "post/new", "certificate/new", "newsletter", "newsletter/contacts", "newsletter/new", "automation", "automation/new"]) {
    await page.goto(`/studio#${at}`);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
