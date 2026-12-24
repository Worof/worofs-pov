import type { Issue } from "@/domain/issue";
import type { Profile } from "@/domain/profile";
import type { Discipline, Project } from "@/domain/project";

/**
 * Small, separate contracts: a page asks only for what it reads.
 * Swap the implementation (a CMS, the GitHub API) without touching a page.
 */
export interface ProjectReader {
  all(): Promise<readonly Project[]>;
  bySlug(slug: string): Promise<Project | null>;
}

export interface ProjectFinder {
  featured(): Promise<readonly Project[]>;
  byDiscipline(discipline: Discipline): Promise<readonly Project[]>;
  neighbours(slug: string): Promise<{ previous: Project; next: Project } | null>;
}

export interface IssueReader {
  all(): Promise<readonly Issue[]>;
  bySlug(slug: string): Promise<Issue | null>;
}

export interface ProfileReader {
  get(): Promise<Profile>;
}
