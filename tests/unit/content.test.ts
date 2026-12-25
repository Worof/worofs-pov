import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { problems } from "@/cms/clean";
import type { Entry } from "@/cms/fields";
import { parseMarkdown } from "@/cms/markdown";
import { TYPES, typeOf } from "@/cms/schema";
import entries from "@/content/entries.json";
import { BUILT_IN } from "@/domain/page";
import { filterProjects, parseFilter } from "@/features/projects/filter";
import { AREAS } from "@/features/scene/hotspots";
import { issueRepository, pageRepository, profileRepository, projectRepository, sceneRepository } from "@/repositories";

const all = entries as Entry[];
const [projects, categories, issues, hotspots, menu] = await Promise.all([projectRepository.all(), projectRepository.categories(), issueRepository.all(), sceneRepository.hotspots(), pageRepository.menu()]);

describe("the content that ships with the site", () => {
  it("is complete by the studio's own rules", () => expect(all.flatMap((e) => problems(typeOf(e.type).fields, e.data).map((p) => `${e.type}/${e.slug}: ${p}`))).toEqual([]));
  it("has one address per entry", () => expect(new Set(all.map((e) => `${e.type}/${e.slug}`)).size).toBe(all.length));
  it("uses only fields the studio knows, so nothing is lost on the first save", () => {
    const strange = all.flatMap((e) => Object.keys(e.data as object).filter((k) => !typeOf(e.type).fields.some((f) => f.name === k)).map((k) => `${e.type}/${e.slug}.${k}`));
    expect(strange).toEqual([]);
  });
  it("points only at images that exist", () => {
    const used = [...new Set(JSON.stringify(all).match(/\/(work|photos|logos|video)\/[\w-]+\.\w+/g))];
    expect(used.length).toBeGreaterThan(40);
    expect(used.filter((src) => !existsSync(`public${src}`))).toEqual([]);
  });
  // Train to Hire has just begun: there is nothing to photograph yet.
  it("shows a real image for every project", () => expect(projects.filter((p) => !p.shots.length && p.slug !== "train-to-hire").map((p) => p.slug)).toEqual([]));
  it("describes every project image", () => expect(projects.flatMap((p) => p.shots).filter((s) => !s.alt)).toEqual([]));
  it("sends every hotspot to a page that exists", () => {
    const pages = new Set([...menu.map((n) => n.href), ...issues.map((i) => `/pov/${i.slug}`)]);
    expect(hotspots.map((h) => h.slug).sort()).toEqual(Object.keys(AREAS).sort());
    expect(hotspots.flatMap((h) => [h.href, ...h.peek.map((p) => p.href)]).map((h) => h.split(/[?#]/)[0]!).filter((t) => !pages.has(t))).toEqual([]);
  });
  it("has every built-in page and every type that must exist once", async () => {
    for (const slug of BUILT_IN) expect(await pageRepository.bySlug(slug)).not.toBeNull();
    for (const t of TYPES.filter((x) => x.single)) expect(all.filter((e) => e.type === t.id)).toHaveLength(1);
    expect((await profileRepository.settings()).email).toContain("@");
  });
  it("keeps the newsletter readable, without leftover template code", () => {
    expect(JSON.stringify(issues)).not.toMatch(/YOUR_|\{\{|<\w/);
    for (const i of issues.filter((x) => x.number > 0)) expect(parseMarkdown(i.body).length).toBeGreaterThan(10);
    const numbers = issues.filter((x) => x.number > 0).map((x) => x.number);
    expect(numbers).toEqual([...numbers].sort((a, b) => b - a));
  });
});

describe("projects", () => {
  it("filters by category and treats an unknown filter as everything", () => {
    expect(filterProjects(projects, "data").every((p) => p.disciplines.includes("data"))).toBe(true);
    expect(parseFilter("nonsense", categories)).toBe("all");
    expect(filterProjects(projects, parseFilter(null, categories))).toHaveLength(projects.length);
  });
  it("wraps from the last project to the first", async () => {
    expect((await projectRepository.neighbours(projects.at(-1)!.slug))?.next.slug).toBe(projects[0]!.slug);
    expect(await projectRepository.neighbours("missing")).toBeNull();
  });
  it("resolves brands to their logos", () => expect(projects.find((p) => p.slug === "kwefi")!.brands[0]!.logo?.src).toBe("/logos/kwefi.webp"));
});
