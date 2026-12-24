import type { Brand, Clip, ExternalLink, Shot } from "./media";

/** A way of sorting the work: AI, Engineering, Creative… */
export interface Category {
  slug: string;
  title: string;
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
  videos: readonly Clip[];
  brands: readonly Brand[];
  featured: boolean;
}
