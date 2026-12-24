import { describe, expect, it, vi } from "vitest";
import { arrange } from "@/domain/issue";
import { clean, problems, safeUrl, slugify } from "@/cms/clean";
import type { Entry } from "@/cms/fields";
import { parseInline, parseMarkdown } from "@/cms/markdown";
import { TYPES, typeOf } from "@/cms/schema";
import { readEmail, toCsv } from "@/domain/subscriber";
import { freeSlug, moved, positionFor } from "@/features/studio/order";
import type { Row } from "@/features/studio/store";
import { BundledSource, SupabaseSource, WithBackup } from "@/repositories/sources";

describe("clean", () => {
  it.each(TYPES.map((t) => [t.id, t.fields] as const))("turns any junk into a complete %s", (_id, fields) => {
    for (const junk of [null, 7, "x", [], { title: {}, links: "no", shots: [1, { src: "javascript:x" }], peek: [null], disciplines: [{}] }]) {
      const out = clean(fields, junk);
      expect(Object.keys(out).sort()).toEqual(fields.map((f) => f.name).sort());
      expect(() => JSON.stringify(out)).not.toThrow();
    }
  });
  it("is stable: cleaning twice changes nothing", () => {
    const once = clean(typeOf("project").fields, { title: "A", links: [{ label: "x", href: "example.com" }] });
    expect(clean(typeOf("project").fields, once)).toEqual(once);
    expect(once.links).toEqual([{ label: "x", href: "https://example.com" }]);
  });
  it("lets only safe addresses through", () => {
    for (const bad of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "data:text/html,x", "//evil.com", "/\\evil.com", "vbscript:x"]) expect(safeUrl(bad)).toBe("");
    for (const good of ["https://a.com/x?y#z", "/work", "/work?show=ai", "#top", "mailto:a@b.com"]) expect(safeUrl(good)).toBe(good);
  });
  it("says what is missing before something goes live", () => {
    expect(problems(typeOf("photo").fields, { title: " " })).toEqual(["Title is empty.", "Photo is empty."]);
    expect(problems(typeOf("brand").fields, { title: "A", href: "not a link" })).toEqual(["Website isn’t a web address."]);
    expect(problems(typeOf("project").fields, { title: "A", kind: "b", summary: "c", links: [{ label: "x" }] })).toEqual(["Links: one link is missing something."]);
  });
  it("makes addresses from English and Arabic titles", () => {
    expect(slugify("What’s in the Cup?!")).toBe("whats-in-the-cup");
    expect(slugify("مُزدان: القصة")).toBe("مزدان-القصة");
    expect(slugify("Café del Nilo")).toBe("cafe-del-nilo");
  });
});

describe("markdown", () => {
  it("reads the shapes a post uses", () => {
    expect(parseMarkdown("## H\n\nA **b**\n\n- one\n- two\n\n1. x\n2. y\n\n> q\n\n:::flow\nA\nB\n:::\n\n![alt](https://a.com/i.png)\n\n---").map((b) => b.type)).toEqual(["h2", "p", "ul", "ol", "quote", "flow", "image", "rule"]);
  });
  it("never lets a dangerous link or raw HTML through", () => {
    expect(parseInline("[x](javascript:alert)")).toEqual([{ type: "text", text: "x" }]);
    expect(parseMarkdown("<script>alert(1)</script>")).toEqual([{ type: "p", children: [{ type: "text", text: "<script>alert(1)</script>" }] }]);
  });
  it("copes with a step list that was never closed", () => expect(parseMarkdown(":::flow\nA")).toHaveLength(1));
});

describe("content sources", () => {
  const entry: Entry = { type: "photo", slug: "a", position: 1, status: "published", data: {} };
  const backup = new BundledSource([entry, { ...entry, slug: "d", status: "draft" }]);
  const down = { published: () => Promise.reject(new Error("down")) };
  it("never shows drafts from the bundled copy", async () => expect(await backup.published()).toEqual([entry]));
  it("uses the bundled copy while the database is empty", async () => expect(await new WithBackup({ published: async () => [] }, backup, () => false).published()).toEqual([entry]));
  it("falls back during a build, and keeps the last good page on a running site", async () => {
    expect(await new WithBackup(down, backup, () => true).published()).toEqual([entry]);
    await expect(new WithBackup(down, backup, () => false).published()).rejects.toThrow("down");
  });
  it("asks the database only for published entries, as a visitor", async () => {
    const get = vi.fn(async (..._args: Parameters<typeof fetch>) => Response.json([entry]));
    await new SupabaseSource("https://db", "key", get as typeof fetch).published();
    const [url, init] = get.mock.calls[0]!;
    expect(String(url)).toContain("status=eq.published");
    expect(init!.headers).toEqual({ apikey: "key" });
  });
});

describe("subscribers", () => {
  it("accepts addresses and refuses typos", () => {
    expect(readEmail(" Reader@Example.com ")).toBe("reader@example.com");
    for (const bad of ["", "a@b", "a b@c.com", "a@b..", "a@b.com,c@d.com", null, 5]) expect(readEmail(bad)).toBeNull();
  });
  it("exports a list that no spreadsheet will run as a formula", () => expect(toCsv([{ id: "1", email: "=1+1@x.co", name: 'Mona "M"', status: "active", page: "/", created_at: "2026-12-24T01:00:00Z", unsubscribed_at: null, tags: ["vip", "reader"] }])).toBe('"email","name","status","subscribed","from","tags"\r\n"\'=1+1@x.co","Mona ""M""","active","2026-12-24","/","vip, reader"'));
});

describe("order", () => {
  const row = (id: string, position: number) => ({ id, position, slug: id, type: "photo", status: "published", data: {} }) as Row;
  const rows = [row("a", 10), row("b", 20), row("c", 30)];
  it("changes only the rows that swap", () => expect(moved(rows, "b", -1)).toEqual([{ id: "b", position: 10 }, { id: "a", position: 20 }]));
  it("untangles rows that share a number", () => expect(moved([row("a", 0), row("b", 0)], "b", -1)).toEqual([{ id: "b", position: 10 }, { id: "a", position: 20 }]));
  it("stops at the ends", () => expect(moved(rows, "a", -1)).toEqual([]));
  it("adds to either end", () => expect([positionFor(rows, "start"), positionFor(rows), positionFor([])]).toEqual([0, 40, 10]));
  it("finds a free address", () => expect(freeSlug("a", new Set(["a", "a-2"]))).toBe("a-3"));
});

describe("blog sections", () => {
  const shelf = (slug: string, newsletter = false) => ({ slug, newsletter, title: slug, text: "", icon: "book" });
  it("puts numbered issues with the newsletter, and never loses a post whose section was deleted", () => {
    const posts = [{ shelf: "", number: 3 }, { shelf: "proof", number: 0 }, { shelf: "deleted", number: 0 }, { shelf: "proof", number: 4 }];
    const { on, loose } = arrange([shelf("letters", true), shelf("proof")], posts);
    expect([on.get("letters"), on.get("proof"), loose]).toEqual([[posts[0]], [posts[1], posts[3]], [posts[2]]]);
    expect(arrange([], posts).loose).toHaveLength(4);
  });
});
