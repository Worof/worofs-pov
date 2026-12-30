import type { Brand, Clip, ExternalLink, Shot } from "./media";

/** Code lives on the Work page, everything briefed, written or filmed on the Creative page. */
export type Place = "work" | "creative";

/** A way of sorting the work: Machine learning, Case studies… */
export interface Category {
  slug: string;
  title: string;
  place: Place;
  /** One or two lines under the title. */
  text: string;
  image?: Shot;
}

export interface ProjectGroup {
  category: Category;
  projects: readonly Project[];
}

export interface Project {
  slug: string;
  title: string;
  /** One line that says what the thing is. */
  kind: string;
  year: string;
  disciplines: readonly string[];
  summary: string;
  question: string;
  did: readonly string[];
  outcome: string;
  /** Longer parts, each with its own title. The text is Markdown. */
  story: readonly { title: string; text: string }[];
  stack: readonly string[];
  links: readonly ExternalLink[];
  shots: readonly Shot[];
  /** Pages of a carousel, in order. */
  slides: readonly Shot[];
  videos: readonly Clip[];
  brands: readonly Brand[];
  featured: boolean;
}
