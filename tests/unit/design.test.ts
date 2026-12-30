import { describe, expect, it } from "vitest";
import { clean } from "@/cms/clean";
import { typeOf } from "@/cms/schema";
import { styleOf } from "@/components/layout/look";
import type { Look } from "@/domain/frame";
import { readLetter } from "@/domain/letter";
import { arrange } from "@/domain/page";
import { contrast } from "@/features/studio/Contrast";
import { placed } from "@/features/studio/sortable";
import { TEXT, TEXT_GROUPS } from "@/i18n/text";
import { words } from "@/i18n/words";

describe("the order of a page", () => {
  const usual = ["a", "b", "c"];
  it("is the usual one until she changes it", () => expect(arrange(usual, []).map((p) => p.id)).toEqual(usual));
  it("keeps her order and what she hid", () => expect(arrange(usual, [{ id: "c", hidden: false }, { id: "a", hidden: true }, { id: "b", hidden: false }])).toEqual([{ id: "c", hidden: false }, { id: "a", hidden: true }, { id: "b", hidden: false }]));
  it("puts a new part after the one it usually follows", () => expect(arrange([...usual, "new"], [{ id: "c", hidden: false }, { id: "a", hidden: false }, { id: "b", hidden: false }]).map((p) => p.id)).toEqual(["c", "new", "a", "b"]));
  it("forgets parts that are gone, and never shows one twice", () => expect(arrange(usual, [{ id: "gone", hidden: false }, { id: "b", hidden: false }, { id: "b", hidden: true }]).map((p) => p.id)).toEqual(["a", "b", "c"]));
  it("moves one item to a new place", () => { expect(placed([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]); expect(placed([1, 2, 3, 4], 3, 0)).toEqual([4, 1, 2, 3]); });
});

describe("the small texts", () => {
  it("has every text in both languages, with the same blanks", () => {
    const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const { en, ar } of TEXT_GROUPS.flatMap((g) => g.rows)) {
      expect(TEXT.ar[ar.at(-1)!], ar.at(-1)).toBeTruthy();
      expect(blanks(TEXT.ar[ar.at(-1)!]!), ar.at(-1)).toEqual(blanks(TEXT.en[en.at(-1)!]!));
    }
  });
  it("uses her words where she wrote some, and the original elsewhere", () => {
    const t = words("en", { openPage: "Go in", "allCoding.many": "{n} things I coded", copied: "  " });
    expect([t.openPage, t.allCoding(3), t.allCoding(1), t.copied]).toEqual(["Go in", "3 things I coded", "See the coding project", "Copied!"]);
  });
  it("fills the certificates line in both languages", () => {
    expect(words("en").certificatesText(31, 0)).toContain("31 levels so far, and one boat");
    expect(words("ar").certificatesText(5, 2)).toContain("5 مراحل حتى الآن، ومهمتان جانبيتان، ومركب");
  });
  it("drops texts the site doesn’t have", () => expect(clean(typeOf("words").fields, { texts: { en: { openPage: "Go", nonsense: "x" }, ar: 3 } })).toEqual({ texts: { en: { openPage: "Go" }, ar: {} } }));
});

describe("the hero and the colours", () => {
  it("keeps everything on the painting", () => {
    const { scene } = clean(typeOf("hero").fields, { scene: { title: { x: 4, y: -1 }, areas: { laptop: { x: 9999, y: 10, w: 5, h: 100 }, broken: { x: "a" } } } }) as { scene: { title: object; areas: object } };
    expect(scene).toEqual({ title: { x: 0.7, y: 0.08 }, areas: { laptop: { x: 1652, y: 10, w: 20, h: 100 } } });
  });
  it("accepts colours only, so nothing else can reach the style of the page", () => {
    const look = clean(typeOf("look").fields, { page: "red; } body { display: none", coral: "#00AA88", textNight: "#ffffff" }) as Look;
    expect(styleOf(look)).toBe(':root:root:not([data-light="night"]) { --coral: #00AA88; }\n:root:root[data-light="night"] { --text: #ffffff; --line: #ffffff; }');
    expect(styleOf(clean(typeOf("look").fields, {}) as Look)).toBe("");
  });
  it("measures contrast", () => { expect(contrast("#000000", "#ffffff")).toBeCloseTo(21); expect(contrast("#777777", "#777777")).toBe(1); });
});

describe("a letter", () => {
  const good = { name: " Sara\nAli ", email: "sara@example.com", message: " Hi\nthere " };
  it("is tidied", () => expect(readLetter(good)).toEqual({ name: "Sara Ali", email: "sara@example.com", message: "Hi\nthere", about: "" }));
  it.each([[{ ...good, email: "nope" }], [{ ...good, message: " " }], [{ ...good, name: "" }], [null], ["x"]])("is refused when something is missing", (x) => expect(readLetter(x)).toBeNull());
});
