import type { Chapter, Exhibit, Stop } from "@/domain/exhibit";
import type { Entry } from "@/cms/fields";
import type { AssistantSettings } from "@/domain/assistant";
import type { Hotspot } from "@/domain/hotspot";
import type { Issue, Shelf } from "@/domain/issue";
import type { Brand } from "@/domain/media";
import type { Section, SitePage } from "@/domain/page";
import type { Certificate, Education, Interest, Photo, Role, Settings, ToolNote } from "@/domain/profile";
import type { FooterBar, HeaderBar, Hero, Look } from "@/domain/frame";
import type { Words } from "@/i18n/words";
import type { Rewrites } from "@/i18n/text";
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
  exhibits(): Promise<readonly Exhibit[]>;
  /** The stops of the walk, and the story told on the boat. */
  stops(): Promise<readonly Stop[]>;
  chapters(): Promise<readonly Chapter[]>;
  photos(): Promise<readonly Photo[]>;
  brands(): Promise<readonly Brand[]>;
}

export interface PageReader {
  bySlug(slug: string): Promise<SitePage | null>;
  /** Pages Worof added herself, without a design of their own. */
  custom(): Promise<readonly SitePage[]>;
  sections(page: string): Promise<readonly Section[]>;
}

export interface ServiceReader {
  all(): Promise<readonly Service[]>;
}

/** What stands around every page, and the words on its buttons. */
export interface FrameReader {
  header(): Promise<HeaderBar>;
  footer(): Promise<FooterBar>;
  hero(): Promise<Hero>;
  look(): Promise<Look>;
  assistant(): Promise<AssistantSettings>;
  words(): Promise<Words>;
  /** Only what she changed, for the parts of the page that run in the browser. */
  rewrites(): Promise<Rewrites>;
}

export interface SceneReader {
  hotspots(): Promise<readonly Hotspot[]>;
}
