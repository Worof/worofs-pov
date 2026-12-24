import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nav } from "@/content/site";
import { filterProjects, parseFilter } from "@/features/projects/filter";
import { hotspots } from "@/features/scene/hotspots";
import { issueRepository, profileRepository, projectRepository } from "@/repositories";
import { StaticProjects } from "@/repositories/static-projects";

const projects = await projectRepository.all();
const issues = await issueRepository.all();
const profile = await profileRepository.get();

describe("content", () => {
  it("has unique project addresses", () => expect(new Set(projects.map((p) => p.slug)).size).toBe(projects.length));
  it("points only at images that exist", () => {
    const shots = [...projects.flatMap((p) => p.shots), ...profile.photos, ...profile.interests.flatMap((i) => (i.image ? [i.image] : []))];
    expect(shots.filter((s) => !existsSync(`public${s.src}`))).toEqual([]);
    expect(shots.every((s) => s.alt.length > 0)).toBe(true);
  });
  it("uses https for every outside link", () => expect(projects.flatMap((p) => p.links).every((l) => l.href.startsWith("https://"))).toBe(true));
  it("sends every hotspot to a page that exists", () => {
    const pages = new Set<string>([...nav.map((n) => n.href), ...issues.map((i) => `/pov/${i.slug}`)]);
    const targets = hotspots.flatMap((h) => [h.href, ...h.peek.map((p) => p.href)]).map((h) => h.split(/[?#]/)[0]!);
    expect(targets.filter((t) => !pages.has(t))).toEqual([]);
  });
  it("carries no template placeholders from the newsletter", () => expect(JSON.stringify(issues)).not.toMatch(/YOUR_|\{\{|<a |<span/));
  it("lists the newest issue first", () => expect(issues[0]!.number).toBeGreaterThan(issues.at(-1)!.number));
});

describe("projects", () => {
  it("filters by discipline and treats an unknown filter as everything", () => {
    expect(filterProjects(projects, "data").every((p) => p.disciplines.includes("data"))).toBe(true);
    expect(parseFilter("nonsense")).toBe("all");
    expect(filterProjects(projects, parseFilter(null))).toHaveLength(projects.length);
  });
  it("wraps from the last project to the first", async () => {
    const repo = new StaticProjects(projects);
    expect((await repo.neighbours(projects.at(-1)!.slug))?.next.slug).toBe(projects[0]!.slug);
    expect(await repo.neighbours("missing")).toBeNull();
  });
});
