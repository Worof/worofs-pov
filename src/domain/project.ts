/** Entities. This layer imports nothing from the rest of the app. */
export const DISCIPLINES = ["ai", "engineering", "data", "creative", "strategy"] as const;
export type Discipline = (typeof DISCIPLINES)[number];

export const DISCIPLINE_LABEL: Record<Discipline, string> = {
  ai: "AI",
  engineering: "Engineering",
  data: "Data science",
  creative: "Creative",
  strategy: "Strategy",
};

export interface Shot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ExternalLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  title: string;
  /** One line that says what the thing is. */
  kind: string;
  year: string;
  disciplines: readonly Discipline[];
  summary: string;
  question: string;
  did: readonly string[];
  outcome: string;
  stack: readonly string[];
  links: readonly ExternalLink[];
  shots: readonly Shot[];
  featured?: boolean;
}
