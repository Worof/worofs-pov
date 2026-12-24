import type { Category, Project } from "@/domain/project";

export const parseFilter = (value: string | null | undefined, categories: readonly Category[]): string =>
  categories.some((c) => c.slug === value) ? value! : "all";

export const filterProjects = (projects: readonly Project[], filter: string) =>
  filter === "all" ? projects : projects.filter((p) => p.disciplines.includes(filter));

export const countBy = (projects: readonly Project[], filter: string) => filterProjects(projects, filter).length;
