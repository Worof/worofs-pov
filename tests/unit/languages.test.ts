import { describe, expect, it } from "vitest";
import type { Entry } from "@/cms/fields";
import { typeOf } from "@/cms/schema";
import entries from "@/content/entries.json";
import { earnedAt } from "@/features/certificates/route";
import { best } from "@/features/projects/pick";
import { toolSprite } from "@/features/projects/tool-sprite";
import dictionary from "@/i18n/arabic.json";
import { localize, plain } from "@/i18n/lang";
import { translate, writing, type Dictionary } from "@/i18n/translate";
import { words } from "@/i18n/words";
import { content } from "@/repositories";

const arabic: Dictionary = dictionary;

describe("addresses in two languages", () => {
  it.each([["/", "/ar"], ["/work", "/ar/work"], ["/work?show=ai", "/ar/work?show=ai"], ["/creative#photos", "/ar/creative#photos"], ["/#more", "/ar#more"], ["/articles", "/ar/articles"]])("%s ↔ %s", (en, ar) => {
    expect(localize("ar", en)).toBe(ar);
    expect(localize("ar", ar)).toBe(ar);
    expect(localize("en", ar)).toBe(en);
    expect(localize("en", en)).toBe(en);
  });
  it.each(["https://example.com/work", "mailto:a@b.c", "#photos", "//evil.com", "/video/x.mp4", "/studio", "/api/refresh", "/newsletter"])("leaves %s alone", (href) => expect(localize("ar", href)).toBe(href));
  it("drops the language", () => expect(["/ar", "/en", "/ar/work", "/en/work", "/work", "/"].map(plain)).toEqual(["/", "/", "/work", "/work", "/work", "/"]));
});

describe("Arabic", () => {
  const { fields } = typeOf("project");
  const data = { title: "Boat", stack: ["C", "Sails"], shots: [{ src: "/a.webp", alt: "A boat", width: 1, height: 1, href: "/work/x" }], links: [{ label: "Open", href: "/work" }], year: "2026" };
  it("prefers her own words, then the ready ones, then English", () => {
    const ar = translate(fields, data, { Boat: "مركب", Sails: " " }, { Boat: "قارب", Sails: "أشرعة" }, "ar") as typeof data;
    expect([ar.title, ar.stack, ar.shots[0]!.alt, ar.year]).toEqual(["مركب", ["C", "أشرعة"], "A boat", "2026"]);
    expect([ar.shots[0]!.href, ar.links[0]!.href, ar.shots[0]!.src]).toEqual(["/ar/work/x", "/ar/work", "/a.webp"]);
  });
  it("covers everything the site ships with", () => {
    const missing = (entries as Entry[]).filter((e) => !typeOf(e.type).oneLanguage).flatMap((e) => writing(typeOf(e.type).fields, e.data).filter(({ text }) => /[a-z]/i.test(text) && !arabic[text]).map(({ text }) => `${e.type}/${e.slug}: ${text}`));
    expect(missing).toEqual([]);
  });
  it("keeps the shape of longer texts", () => {
    for (const [en, ar] of Object.entries(arabic)) expect([en.slice(0, 40), ar.split("\n").length, (ar.match(/\*\*/g) ?? []).length]).toEqual([en.slice(0, 40), en.split("\n").length, (en.match(/\*\*/g) ?? []).length]);
  });
  it("keeps every tool’s icon", () => {
    for (const t of (entries as Entry[]).filter((e) => e.type === "tool").flatMap((e) => (e.data as { tools: string[] }).tools)) expect([t, toolSprite(arabic[t] ?? t)]).toEqual([t, toolSprite(t)]);
  });
  it("reads dates in both languages, so the certificates keep their order", async () => {
    expect(earnedAt("ديسمبر 2026")).toBe(earnedAt("December 2026"));
    const [en, ar] = await Promise.all((["en", "ar"] as const).map(async (l) => (await content(l).profile.certificates()).map((c) => [c.slug, earnedAt(c.when)])));
    expect(ar).toEqual(en);
  });
  it("counts the way Arabic does", () => expect([1, 2, 5, 11, 103].map(words("ar").seePieces)).toEqual(["شاهد العمل", "شاهد العملين", "شاهد 5 أعمال", "شاهد 11 عملًا", "شاهد 103 أعمال"]));
});

describe("the best of a project", () => {
  const shot = (n: number) => ({ src: `/${n}`, alt: "", width: 1, height: 1, title: `${n}` });
  const clip = (n: number) => ({ src: `/${n}`, title: "", poster: "", width: 1, height: 1 });
  it("is three pieces, and says how many there are", () => expect(best({ videos: [], shots: [1, 2, 3, 4].map(shot) })).toMatchObject({ shots: [{ src: "/1" }, { src: "/2" }, { src: "/3" }], total: 4, more: true }));
  it("is everything when there is little", () => expect(best({ videos: [], shots: [shot(1)] })).toMatchObject({ total: 1, more: false }));
  it("lets two films stand alone", () => expect(best({ videos: [clip(1), clip(2)], shots: [shot(3)] })).toMatchObject({ shots: [], total: 3, more: true }));
});
