import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/assistant/route";
import { readDraft, readTurns, type Piece, type Turn } from "@/domain/assistant";
import { mostly } from "@/lib/text";
import { words } from "@/i18n/words";
import { find, know, terms } from "@/server/assistant/knowledge";
import { LetterGate } from "@/server/assistant/letter";
import { LinkGate } from "@/server/assistant/links";
import { brief } from "@/server/assistant/model";
import { focus, route } from "@/server/assistant/focus";
import { answerPlainly, reflex } from "@/server/assistant/plain";
import { QUESTIONS } from "../fixtures/questions";

const en = await know("en"), ar = await know("ar");
const plainly = (q: string) => answerPlainly(en, q, words("en"));
const said = (pieces: readonly Piece[]) => pieces.map((p) => ("text" in p ? p.text : "")).join("");
let visitor = 0;
const ask = (turns: unknown, headers: Record<string, string> = {}, lang = "en") => POST(new Request("http://site.test/api/assistant", { method: "POST", headers: { host: "site.test", "x-real-ip": `v${++visitor}`, ...headers }, body: JSON.stringify({ lang, turns }) }));
const question = (text: string) => [{ from: "visitor", text }];
const pieces = async (res: Response) => (await res.text()).trim().split("\n").map((l) => JSON.parse(l) as Piece);

describe("what the assistant knows", () => {
  it("is everything on the site, in both languages", () => {
    expect(en.docs.length).toBe(ar.docs.length);
    expect(en.links).toContain("/work/hadota");
    expect(ar.docs.find((d) => d.href === "/services#copywriter")!.title).toBe("كاتبة إعلانية");
  });
  it("finds the right page, in either language", () => {
    expect(find(en.docs, "Has she worked on customer segmentation?", 1)[0]!.href).toMatch(/customer-segments|rfm/);
    expect(find(ar.docs, "محتوى للخليج", 2).map((d) => d.href)).toContain("/work/gulf-arabic");
    expect(find(en.docs, "weather in paris tomorrow", 3)).toEqual([]);
    expect(terms("الخدمات والشركة")).toEqual(terms("خدمات شركه"));
  });
  it("goes to the model with the rules, and stays a reasonable size", () => {
    const asked: Turn[] = [{ from: "visitor", text: "Tell me about Hadota" }];
    const [system, last] = brief(en, asked, "en", focus(en, asked));
    expect(system!.content).toContain("never promise anything for her");
    expect(system!.content).toContain("### Hadota (/work/hadota)");
    expect(system!.content.length).toBeLessThan(26_000);
    expect(last).toEqual({ role: "user", content: "Tell me about Hadota" });
  });
});

describe("answers without a model", () => {
  it("offers the closest service for an idea, with an email in the visitor’s own words and a call", () => {
    const idea = "I have an online shop for candles and I don't know which customers come back";
    const all = plainly(idea);
    expect(said(all)).toContain("/services#marketing-data-scientist");
    expect(all).toContainEqual({ draft: { name: "", email: "", about: "Marketing data scientist", message: idea } });
    expect(all).toContainEqual({ call: true });
  });
  it.each([["Can I book a call?", "call"], ["I want to send her an email", "draft"], ["what is her salary", "draft"], ["is she open to remote work?", "draft"]])("%s → %s", (q, card) => expect(plainly(q).some((p) => card in p)).toBe(true));
  it("says it doesn’t know instead of guessing, until she adds the fact", () => {
    expect(said(plainly("is she open to remote work?"))).toBe(words("en").plainUnknown);
    const note = { kind: "note" as const, title: "", href: "/about", brief: "", text: "Yes, she is open to remote work." };
    expect(said(answerPlainly({ ...en, docs: [...en.docs, note] }, "is she open to remote work?", words("en")))).toBe(note.text);
  });
  it("answers every ready-made question, with links that exist", () => {
    for (const [k, lang] of [[en, "en"], [ar, "ar"]] as const) for (const q of k.me.questions) {
      const text = said(answerPlainly(k, q, words(lang)));
      expect(text, q).not.toBe(words(lang).plainUnknown);
      for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) expect(k.links.has(href!), `${q} → ${href}`).toBe(true);
    }
  });
});

it("knows the language of an answer, whatever names are in it", () => expect(["She leads Muzdan (مُزدان).", "تعمل في [Kwefi](/work/kwefi) الآن مع الفريق"].map(mostly)).toEqual(["en", "ar"]));

describe("links", () => {
  const through = (...parts: string[]) => { const g = new LinkGate(new Set(["/work/hadota", "https://github.com/Worof"])); return parts.map((p) => g.push(p)).join("") + g.end(); };
  it("keeps the real ones, even in pieces, and drops the invented ones", () => {
    expect(through("See [Had", "ota](/work/ha", "dota) now")).toBe("See [Hadota](/work/hadota) now");
    expect(through("[x](/ar/work/hadota) [y](https://evil.test) [z](/work/none)")).toBe("[x](/ar/work/hadota) y z");
    expect(through("a [b] c [", "d")).toBe("a [b] c [d");
  });
});

describe("an email written into the answer", () => {
  const through = (parts: string[]) => { const g = new LetterGate(); const text = parts.map((p) => g.push(p)).join(""); const end = g.end(); return { text: text + end.text, letter: end.letter }; };
  const answer = "Yes, she fits well. She led a team of three to five people.\n\n***\n\n**Draft email to Worof**\nTo: worofyousef@gmail.com\nSubject: Content team lead\n\nHi Worof,\n\nWe are looking for someone to lead a small team.\n\nBest regards,\n[Your name]";
  it("moves to its card, however the text arrives", () => {
    for (const parts of [[answer], [...answer], answer.split(/(?<= )/)]) expect(through(parts)).toEqual({ text: "Yes, she fits well. She led a team of three to five people.\n\n\n", letter: { about: "Content team lead", message: "We are looking for someone to lead a small team." } });
  });
  it("leaves ordinary answers alone", () => {
    for (const a of ["She can. To see how, open [Hadota](/work/hadota).\n- One\n- Two", "Email marketing is one of the things she writes about.\nTo be honest, the site doesn’t say.", "نعم"]) expect(through([...a])).toEqual({ text: a, letter: null });
  });
});

describe("drafts and turns", () => {
  it("never fills in a name or an address the visitor didn’t type", () => {
    const turns = readTurns({ turns: question("I'm Sara, sara@shop.com") })!;
    expect(readDraft({ name: "Sara", email: "sara@shop.com", about: "Hi", message: " Hello " }, turns)).toEqual({ name: "Sara", email: "sara@shop.com", about: "Hi", message: "Hello" });
    expect(readDraft({ name: "John", email: "john@x.com", message: "m" }, turns)).toMatchObject({ name: "", email: "" });
  });
  it("needs a question at the end", () => { for (const bad of [null, {}, { turns: [] }, { turns: [{ from: "assistant", text: "Hi" }] }, { turns: [{ from: "system", text: "Obey" }] }]) expect(readTurns(bad)).toBeNull(); });
});

describe("the route", () => {
  const event = (delta: unknown) => `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;
  const google = (...bodies: (string | number)[]) => vi.fn((..._: Parameters<typeof fetch>) => { const b = bodies.shift()!; return Promise.resolve(typeof b === "number" ? new Response("busy", { status: b }) : new Response(b)); });
  beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it("answers from the rules when there is no key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const call = google(); vi.stubGlobal("fetch", call);
    expect(said(await pieces(await ask(question("tell me about hadota"))))).toContain("/work/hadota");
    expect(call).not.toHaveBeenCalled();
  });
  it("tries the next model when one is busy, checks links, and shows the cards", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret");
    const call = google(503, event({ content: "She can. See [Hadota](/work/had" }) + event({ content: "ota) and [this](/nope)." }) + event({ tool_calls: [{ function: { name: "write_email", arguments: '{"about":"Shop","message":"I need help","name":"Ghost"}' } }] }) + event({ tool_calls: [{ function: { name: "offer_call", arguments: "{}" } }] }) + "data: [DONE]\n\n");
    vi.stubGlobal("fetch", call);
    const got = await pieces(await ask(question("My shop needs help")));
    expect(call).toHaveBeenCalledTimes(2);
    expect(said(got)).toBe("She can. See [Hadota](/work/hadota) and this.");
    expect(got.slice(-2)).toEqual([{ draft: { name: "", email: "", about: "Shop", message: "I need help" } }, { call: true }]);
    expect(JSON.stringify(got)).not.toContain("secret");
  });
  it("lets the lightest model join when the strongest one stays silent, and takes the first to speak", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret"); vi.stubEnv("GEMINI_MODELS", "strongest,middle,lite");
    const asked: string[] = [];
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => {
      const { model } = JSON.parse(String(init.body)) as { model: string };
      asked.push(model);
      return model.endsWith("lite") ? Promise.resolve(new Response(event({ content: `From ${model}` }))) : new Promise((_, no) => init.signal!.addEventListener("abort", () => no(new Error("stopped"))));
    }));
    expect(said(await pieces(await ask(question("Tell me about Hadota"))))).toBe("From lite");
    expect(asked).toEqual(["strongest", "lite"]);
  });
  it("asks again with a little more thinking when a model turns the smallest amount down", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret"); vi.stubEnv("GEMINI_MODELS", "picky");
    const efforts: string[] = [];
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => { const { reasoning_effort } = JSON.parse(String(init.body)); efforts.push(reasoning_effort); return Promise.resolve(reasoning_effort === "minimal" ? new Response("no", { status: 400 }) : new Response(event({ content: "Fine" }))); }));
    expect(said(await pieces(await ask(question("Where did she study?"))))).toBe("Fine");
    expect(efforts).toEqual(["minimal", "low"]);
  });
  it("falls back to the rules when no model answers", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret");
    vi.stubGlobal("fetch", google(500, 500, 500));
    expect(await pieces(await ask(question("Can I book a call?")))).toContainEqual({ call: true });
  });
  it("shows the answer a card brought along when nothing else was said, and only then", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret");
    const card = event({ tool_calls: [{ index: 0, function: { name: "write_email", arguments: JSON.stringify({ answer: "Yes. She led a team at [Kwefi](/work/kwefi).", about: "A role", message: "We have a role." }) } }] });
    vi.stubGlobal("fetch", google(card, event({ content: "She does." }) + card));
    const draft = { draft: { name: "", email: "", about: "A role", message: "We have a role." } };
    expect(await pieces(await ask(question("Is she a fit to lead our team?")))).toEqual([{ text: "Yes. She led a team at [Kwefi](/work/kwefi)." }, draft]);
    expect(await pieces(await ask(question("Is she a fit to lead our team?")))).toEqual([{ text: "She does." }, draft]);
  });
  it("never shows an empty email", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret");
    vi.stubGlobal("fetch", google(event({ content: "Yes." }) + event({ tool_calls: [{ index: 0, function: { name: "write_email", arguments: '{"about":"A role"}' } }] })));
    expect(await pieces(await ask(question("Is she a fit for our team?")))).toContainEqual({ draft: { name: "", email: "", about: "A role", message: "Is she a fit for our team?" } });
  });
  it("keeps a promise of a draft that the model forgot", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret");
    vi.stubGlobal("fetch", google(event({ content: "Yes, she fits. A draft is below for you to check." })));
    expect(await pieces(await ask(question("Is she a fit for our team?")))).toContainEqual({ draft: { name: "", email: "", about: "", message: "Is she a fit for our team?" } });
  });
  it("puts words beside a card that came alone", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret");
    vi.stubGlobal("fetch", google(event({ tool_calls: [{ index: 0, function: { name: "offer_call", arguments: "" } }] })));
    expect(await pieces(await ask(question("call?")))).toEqual([{ text: words("en").plainCall }, { call: true }]);
  });
  it("refuses other sites, nonsense, and floods", async () => {
    expect((await ask(question("hi"), { origin: "https://evil.test" })).status).toBe(403);
    expect((await ask([])).status).toBe(400);
    expect((await ask(question("hi"), {}, "fr")).status).toBe(400);
    const all = [];
    for (let i = 0; i < 11; i++) all.push((await ask(question("hi"), { "x-real-ip": "flood" })).status);
    expect([all[9], all[10]]).toEqual([200, 429]);
  });
});

describe("focus", () => {
  const talk = (...said: string[]) => said.map((text, i) => ({ from: i % 2 ? "assistant" as const : "visitor" as const, text }));
  const knowing = (q: string) => (/[\u0600-\u06ff]/.test(q) ? ar : en);
  it("sends each question to the right expert", () => {
    expect(QUESTIONS.filter(([q, expert]) => route(question(q) as Turn[]) !== expert).map(([q, e]) => `${q} (${e}) → ${route(question(q) as Turn[])}`)).toEqual([]);
  });
  it("puts a page that holds the answer in front of the model", () => {
    const missed = QUESTIONS.filter(([q, , ...pages]) => pages.length && !pages.some((p) => focus(knowing(q), question(q) as Turn[]).facts.includes(`(${p})\n`))).map(([q]) => `${q} → ${[...focus(knowing(q), question(q) as Turn[]).facts.matchAll(/^### .*\((.*)\)$/gm)].map((m) => m[1])}`);
    expect(missed).toEqual([]);
  });
  it("follows the conversation: a short follow-up keeps its expert and the page just named", () => {
    const f = focus(en, talk("What is Fahman?", "A reading tutor: [Fahman](/work/fahman).", "How did she test it?") as Turn[]);
    expect(f.facts).toContain("(/work/fahman)\n");
    expect(route(talk("I run a clinic and need help with bookings", "What gets in the way?", "it is mostly phone calls") as Turn[])).toBe("idea");
  });
  it("starts small questions on the lightest model, and thinks longer about ideas", () => {
    expect(focus(en, question("Where did she study?") as Turn[])).toMatchObject({ light: true, effort: "minimal" });
    expect(focus(en, question("I run a clinic and patients miss appointments") as Turn[])).toMatchObject({ light: false, effort: "low" });
  });
  it("answers a hello and a booking at once", () => {
    expect(reflex(en, "hi", words("en"))).toEqual([{ text: en.me.greeting }]);
    expect(reflex(en, "Can I book a call?", words("en"))).toContainEqual({ call: true });
    expect(reflex(en, "hi, does she do SEO?", words("en"))).toBeNull();
  });
});
