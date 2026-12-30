import type { Brand, Shot } from "./media";

export interface Role {
  title: string;
  place: string;
  when: string;
  did: string;
  brand?: Brand;
}

export interface Education {
  title: string;
  place: string;
  when: string;
}

export interface Certificate {
  slug: string;
  title: string;
  issuer: string;
  when: string;
  topic: "ai" | "data" | "marketing" | "creative" | "engineering";
  brand?: Brand;
  image?: Shot;
  href: string;
  /** One playful sentence, shown when its level is picked. */
  line: string;
}

export interface Interest {
  slug: string;
  title: string;
  story: string;
  image?: Shot;
  linkLabel: string;
  linkHref: string;
}

export interface ToolNote {
  slug: string;
  title: string;
  paper: "lined" | "kraft" | "grid" | "sticky" | "news";
  tools: readonly string[];
}

export interface Photo {
  title: string;
  image: Shot;
}

/** The lines that belong to the whole site rather than to one page. */
export interface Settings {
  name: string;
  jobTitle: string;
  email: string;
  /** Where people pick a time for a call. */
  booking: string;
  location: string;
  /** What she is doing at the moment, in one sentence. */
  now: string;
  languages: string;
  tagline: string;
  linkedin: string;
  github: string;
  instagram: string;
  blog: string;
  homeIntro: string;
  storyTitle: string;
  story: string;
  footerLine: string;
  /** How a job goes, from the first message to the end. */
  steps: readonly { title: string; text: string }[];
  newsletterTitle: string;
  newsletterText: string;
  /** The sign-up form at Brevo. */
  newsletterLink: string;
}
