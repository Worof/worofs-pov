import type { Discipline, Project } from "@/domain/project";
import type { ProjectFinder, ProjectReader } from "./contracts";

export class StaticProjects implements ProjectReader, ProjectFinder {
  constructor(private readonly projects: readonly Project[]) {}

  async all() {
    return this.projects;
  }

  async bySlug(slug: string) {
    return this.projects.find((p) => p.slug === slug) ?? null;
  }

  async featured() {
    return this.projects.filter((p) => p.featured);
  }

  async byDiscipline(discipline: Discipline) {
    return this.projects.filter((p) => p.disciplines.includes(discipline));
  }

  async neighbours(slug: string) {
    const n = this.projects.length;
    const i = this.projects.findIndex((p) => p.slug === slug);
    const previous = this.projects[(i - 1 + n) % n];
    const next = this.projects[(i + 1) % n];
    return i < 0 || !previous || !next ? null : { previous, next };
  }
}
