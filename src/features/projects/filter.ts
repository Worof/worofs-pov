import { DISCIPLINES, type Discipline, type Project } from "@/domain/project";

export type Filter = Discipline | "all";

export const parseFilter = (value: string | null | undefined): Filter =>
  DISCIPLINES.includes(value as Discipline) ? (value as Discipline) : "all";

export const filterProjects = (projects: readonly Project[], filter: Filter) =>
  filter === "all" ? projects : projects.filter((p) => p.disciplines.includes(filter));

export const countBy = (projects: readonly Project[], filter: Filter) => filterProjects(projects, filter).length;
