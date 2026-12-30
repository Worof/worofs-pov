import type { Entry } from "@/cms/fields";
import type { Hotspot } from "@/domain/hotspot";
import type { Issue, Shelf } from "@/domain/issue";
import type { Brand } from "@/domain/media";
import type { NavItem, Section, SitePage } from "@/domain/page";
import type { Certificate, Education, Interest, Photo, Role, Settings, ToolNote } from "@/domain/profile";
import type { Service } from "@/domain/service";
import type { Category, Place, Project, ProjectGroup } from "@/domain/project";

/** Where published entries come from: the database, the copy inside the site, or anything added later. */
export interface ContentSource {
  published(): Promise<readonly Entry[]>;
}

/** Small, separate contracts: a page asks only for what it reads. */
export interface ProjectReader {
  all(): Promise<readonly Project[]>;
  bySlug(slug: string): Promise<Project | null>;
  categories(): Promise<readonly Category[]>;
}

export interface ProjectFinder {
  featured(): Promise<readonly Project[]>;
  groups(place: Place): Promise<readonly ProjectGroup[]>;
  neighbours(slug: string): Promise<{ previous: Project; next: Project } | null>;
}

export interface IssueReader {
  all(): Promise<readonly Issue[]>;
  shelves(): Promise<readonly Shelf[]>;
  bySlug(slug: string): Promise<Issue | null>;
}

export interface ProfileReader {
  settings(): Promise<Settings>;
  roles(): Promise<readonly Role[]>;
  education(): Promise<readonly Education[]>;
  certificates(): Promise<readonly Certificate[]>;
  interests(): Promise<readonly Interest[]>;
  tools(): Promise<readonly ToolNote[]>;
  photos(): Promise<readonly Photo[]>;
  brands(): Promise<readonly Brand[]>;
}

export interface PageReader {
  bySlug(slug: string): Promise<SitePage | null>;
  /** Pages Worof added herself, without a design of their own. */
  custom(): Promise<readonly SitePage[]>;
  menu(): Promise<readonly NavItem[]>;
  sections(page: string): Promise<readonly Section[]>;
}

export interface ServiceReader {
  all(): Promise<readonly Service[]>;
}

export interface SceneReader {
  hotspots(): Promise<readonly Hotspot[]>;
}
