import type { Category, Place, Project, ProjectGroup } from "@/domain/project";
import type { ProjectFinder, ProjectReader } from "./contracts";
import type { Library } from "./library";

type Stored = Omit<Project, "brands"> & { brands: string[] };

export class Projects implements ProjectReader, ProjectFinder {
  constructor(private readonly library: Library) {}

  async all(): Promise<readonly Project[]> {
    const [projects, brands] = await Promise.all([this.library.list<Stored>("project"), this.library.brands()]);
    return projects.map((p) => ({ ...p, brands: p.brands.flatMap((slug) => brands.get(slug) ?? []) }));
  }

  categories() {
    return this.library.list<Category>("category");
  }

  async bySlug(slug: string) {
    return (await this.all()).find((p) => p.slug === slug) ?? null;
  }

  async featured() {
    return (await this.all()).filter((p) => p.featured);
  }

  /** Each project once, under the first of its categories on that page. One without any category waits at the end of the Work page. */
  async groups(place: Place): Promise<readonly ProjectGroup[]> {
    const [all, categories] = await Promise.all([this.all(), this.categories()]);
    const here = categories.filter((c) => c.place === place);
    const homes = new Map(all.map((p) => [p, p.disciplines.map((d) => here.find((c) => c.slug === d)).find(Boolean)]));
    const groups = here.map((category) => ({ category, projects: all.filter((p) => homes.get(p) === category) }));
    const lost = place === "work" ? all.filter((p) => !p.disciplines.some((d) => categories.some((c) => c.slug === d))) : [];
    return [...groups, { category: { slug: "more", title: "More", place, text: "" }, projects: lost }].filter((g) => g.projects.length);
  }

  /** The one before and the one after, among projects of the same page. */
  async neighbours(slug: string) {
    const order = await Promise.all((["work", "creative"] as const).map(async (place) => (await this.groups(place)).flatMap((g) => g.projects)));
    const all = order.find((projects) => projects.some((p) => p.slug === slug)) ?? [];
    const n = all.length;
    const i = all.findIndex((p) => p.slug === slug);
    const previous = all[(i - 1 + n) % n];
    const next = all[(i + 1) % n];
    return i < 0 || n < 2 || !previous || !next ? null : { previous, next };
  }
}
