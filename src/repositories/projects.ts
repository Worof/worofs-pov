import type { Category, Project } from "@/domain/project";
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

  async byDiscipline(discipline: string) {
    return (await this.all()).filter((p) => p.disciplines.includes(discipline));
  }

  async neighbours(slug: string) {
    const all = await this.all();
    const n = all.length;
    const i = all.findIndex((p) => p.slug === slug);
    const previous = all[(i - 1 + n) % n];
    const next = all[(i + 1) % n];
    return i < 0 || n < 2 || !previous || !next ? null : { previous, next };
  }
}
