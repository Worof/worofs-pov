import { afterEach, describe, expect, it, vi } from "vitest";
import type { Newsletter } from "@/domain/newsletter";
import { readContacts, readCsv } from "@/domain/subscriber";
import { composeEmail, forEveryone, issueProblems, personalise } from "@/features/newsletter/email";
import { BrevoMailer, type Mailer, type Message, type Sent } from "@/server/mailer";
import { sendNext, type Outbox } from "@/server/send-issue";

const SITE = "https://site.example";
const issue = { slug: "عدد-1", subject: "أهلًا {{name|صديقي}}", preheader: "سطر", lang: "ar", format: "text", on_site: true, body: "## عنوان\n\nHi {{ name }}, [read](https://a.example/?x=1&y=2) and [again](https://a.example/?x=1&y=2) or [the blog](/pov).\n\n![كوب](/photos/a.webp)" } as Newsletter;
const mona = { delivery: "d-1", token: "t-1", name: "Mona <b>" };

describe("an email", () => {
  const email = composeEmail(issue, SITE);
  it("counts each address once and never puts it in the link", () => {
    expect(email.links).toEqual(["https://a.example/?x=1&y=2", `${SITE}/pov`, `${SITE}/newsletter/%D8%B9%D8%AF%D8%AF-1`]);
    expect(email.html.match(/api\/mail\/click\/__DELIVERY__\/1"/g)).toHaveLength(2);
    expect(email.html).not.toContain("a.example");
  });
  it("carries the reader's own name and way out, safely", () => {
    const html = personalise(email.html, mona, true);
    expect(html).toContain("Hi Mona &lt;b&gt;,");
    expect(html).toContain(`${SITE}/unsubscribe?r=t-1&amp;d=d-1`);
    expect(html).toContain(`${SITE}/api/mail/open/d-1`);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(`src="${SITE}/photos/a.webp"`);
    expect(html).not.toMatch(/\{\{|__READER__|__DELIVERY__/);
    expect(personalise(issue.subject, { ...mona, name: "" }, false)).toBe("أهلًا صديقي");
    expect(personalise(email.text, mona, false)).toContain(`${SITE}/unsubscribe?r=t-1&d=d-1`);
  });
  it("can't be used to run code", () => {
    const { html } = composeEmail({ ...issue, body: "<img src=x onerror=alert(1)> [x](javascript:alert(1))" }, SITE);
    expect(html).not.toMatch(/<img src=x|href="javascript/);
  });
  it("on the site shows nobody's details and counts nothing", () => {
    const html = forEveryone(issue, SITE);
    expect(html).toContain("Hi ,");
    expect(html).not.toMatch(/api\/mail|unsubscribe\?r=|__/);
    expect(html).toContain('href="https://a.example/?x=1&amp;y=2"');
  });
  it("takes HTML made for Brevo as it is", () => {
    const own = { ...issue, format: "html" as const, body: '<html><body><p>Hi {{ contact.FIRSTNAME }}</p><a class="b" href="https://b.example">b</a><a href="{{ mirror }}">m</a><a href="{{ unsubscribe }}">u</a><script>bad()</script></body></html>' };
    const made = composeEmail(own, SITE), html = personalise(made.html, mona, true);
    expect(made.links).toEqual(["https://b.example", `${SITE}/newsletter/%D8%B9%D8%AF%D8%AF-1`]);
    expect(html).toContain("/unsubscribe?r=t-1&amp;d=d-1");
    expect(html.match(/unsubscribe\?r=/g)).toHaveLength(1);
    expect(html).not.toMatch(/<script|\{\{/);
    // The same call again gives the same answer, and one without a way out gets it.
    expect(composeEmail(own, SITE).html).toBe(made.html);
    expect(composeEmail({ ...own, body: "<p>Hello</p>" }, SITE).html).toContain("/unsubscribe?r=");
  });
  it("says what is missing before it goes out", () => {
    expect(issueProblems(issue)).toEqual([]);
    expect(issueProblems({ ...issue, subject: " ", body: "" })).toHaveLength(2);
    expect(issueProblems({ ...issue, format: "html", body: '<img alt="x" src="images/cup.png"><img src="https://a.example/b.png">' })).toEqual([expect.stringContaining("images/cup.png.")]);
    expect(issueProblems({ ...issue, body: "Hi {{surname}}" })[0]).toContain("{{surname}}");
  });
});

describe("importing contacts", () => {
  it("reads what Brevo and others export", () => {
    const brevo = 'CONTACT ID;EMAIL;FIRSTNAME;LASTNAME;EMAIL_BLACKLISTED\r\n1;Mona@Example.com;"Mona; M";Ali;false\r\n2;left@example.com;;;TRUE\r\n3;not-an-email;X;;false\r\n';
    expect(readContacts(brevo)).toEqual({ contacts: [{ email: "mona@example.com", name: "Mona; M Ali", status: "active" }, { email: "left@example.com", name: "", status: "unsubscribed" }], unreadable: ["3, not-an-email, X, false"] });
    expect(readContacts("\ufeffName,Email Address\nسارة,sara@example.com").contacts).toEqual([{ email: "sara@example.com", name: "سارة", status: "active" }]);
  });
  it("reads a pasted list, once per person", () => {
    const { contacts, unreadable } = readContacts('Mona <mona@example.com>\nahmed@example.com, "Ali, H" <ali@example.com>; MONA@example.com\nhello');
    expect(contacts.map((c) => [c.email, c.name])).toEqual([["mona@example.com", "Mona"], ["ahmed@example.com", ""], ["ali@example.com", "Ali, H"]]);
    expect(unreadable).toEqual(["hello"]);
  });
  it("keeps quotes, line breaks and empty cells in place", () => expect(readCsv('a,b\n"x ""y""\nz",\n\n')).toEqual([["a", "b"], ['x "y"\nz', ""]]));
  it("brings back its own export", () => expect(readContacts('"email","name","status","subscribed","from"\r\n"a@b.co","Ann","unsubscribed","2026-01-01","/"').contacts).toEqual([{ email: "a@b.co", name: "Ann", status: "unsubscribed" }]));
});

describe("sending", () => {
  const people = Array.from({ length: 10 }, (_, i) => ({ id: `d${i}`, email: `p${i}@example.com`, name: "", token: `t${i}` }));
  const run = async (answer: (m: Message) => Sent) => {
    const sent: Message[] = [];
    let results: Parameters<Outbox["report"]>[0] = [];
    const mail: Mailer = { state: async () => ({ ready: true }), send: async (m) => { sent.push(m); return answer(m); } };
    const step = await sendNext(issue, { claim: async (n) => people.slice(0, n), report: async (r) => { results = r; return r.filter((x) => x.status === "queued").length; } }, mail, SITE);
    return { step, sent, results };
  };
  it("gives each person their own email", async () => {
    const { step, sent } = await run(() => ({ ok: true }));
    expect(step).toEqual({ left: 0 });
    expect(new Set(sent.map((m) => m.unsubscribe)).size).toBe(10);
    expect(sent[3]!.html).toContain("/unsubscribe?r=t3&amp;d=d3");
    expect(sent[3]!.html).not.toContain("t2");
  });
  it("carries on past one bad address", async () => {
    const { step, results } = await run((m) => (m.to.startsWith("p2") ? { ok: false, why: "address", message: "No such mailbox" } : { ok: true }));
    expect(step.left).toBe(0);
    expect(results[2]).toEqual({ id: "d2", status: "failed", error: "No such mailbox" });
  });
  it("stops at the daily limit and keeps the rest waiting", async () => {
    const { step, sent, results } = await run((m) => (Number(m.to[1]) >= 5 ? { ok: false, why: "limit", message: "Tomorrow" } : { ok: true }));
    expect(step).toEqual({ left: 5, paused: "Tomorrow" });
    expect(sent.length).toBeLessThan(10);
    expect(results.filter((r) => r.status === "sent")).toHaveLength(5);
  });
});

describe("Brevo", () => {
  const message: Message = { key: "k", to: "a@b.co", subject: "s", html: "h", text: "t", unsubscribe: "https://u" };
  const answers = (...list: [number, object][]) => {
    const calls: { url: string; body: { headers?: object; sender?: { email: string } } }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.endsWith("/senders")) return Response.json({ senders: [{ email: "other@x.co", active: true }, { email: "me@x.co", active: false }] });
      calls.push({ url, body: JSON.parse(String(init.body ?? "{}")) });
      const [status, body] = list.shift()!;
      return Response.json(body, { status });
    });
    return calls;
  };
  const brevo = () => new BrevoMailer("key", { name: "Me", email: "me@x.co" });
  afterEach(() => vi.unstubAllGlobals());

  it("uses an address Brevo has verified", async () => {
    const calls = answers([201, {}]);
    expect(await brevo().send(message)).toEqual({ ok: true });
    expect(calls[0]!.body.sender!.email).toBe("other@x.co");
    expect(calls[0]!.body.headers).toMatchObject({ idempotencyKey: "k", "List-Unsubscribe": "<https://u>" });
  });
  it("sends without the unsubscribe header if Brevo refuses it", async () => {
    const calls = answers([400, { code: "invalid_parameter", message: "headers are not valid" }], [201, {}]);
    expect(await brevo().send(message)).toEqual({ ok: true });
    expect(calls[1]!.body.headers).toEqual({ idempotencyKey: "k" });
  });
  it("treats a repeat as sent, and knows a limit from a bad address and a wrong setup", async () => {
    for (const [status, body, want] of [[400, { code: "duplicate_request" }, { ok: true }], [402, { code: "not_enough_credits" }, { why: "limit" }], [429, {}, { why: "limit" }], [401, { message: "We have detected you are using an unrecognised IP address" }, { why: "setup", message: expect.stringContaining("Authorized IPs") }], [400, { message: "email is not valid in to" }, { why: "address" }]] as const) {
      answers([status, body]);
      expect(await brevo().send(message)).toMatchObject(want);
    }
  });
});

