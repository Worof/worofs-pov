import type { Clip, Shot } from "./media";

export interface SitePage {
  slug: string;
  title: string;
  /** Markdown shown under the title. */
  intro: string;
  /** Used by search engines and link previews. */
  description: string;
  menuLabel: string;
  /** Her order for this page, and what she hid. Empty means the original order. */
  parts: readonly Placed[];
  icon: string;
  image?: Shot;
}

export interface Placed {
  id: string;
  hidden: boolean;
}

/** One part of a page, as the studio lists it. `edit` is where its words are. */
export interface Part {
  id: string;
  label: string;
  edit: string;
}

/** The parts each built-in page is made of, below its title, in their original order. */
export const PARTS: Record<string, readonly Part[]> = {
  home: [
    { id: "story", label: "Your story in short", edit: "settings" }, { id: "featured", label: "Chosen projects", edit: "project" }, { id: "hire", label: "What we can make together", edit: "service" }, { id: "brands", label: "Names you worked with", edit: "brand" },
    { id: "film", label: "Moving film of photos", edit: "photo" }, { id: "issue", label: "The latest newsletter issue", edit: "post" }, { id: "join", label: "Newsletter sign-up", edit: "settings" },
  ],
  about: [{ id: "path", label: "Timeline and your drawing", edit: "role" }, { id: "certificates", label: "Certificates map", edit: "certificate" }, { id: "school", label: "Still learning, languages and buttons", edit: "education" }],
  services: [{ id: "service", label: "Services", edit: "service" }, { id: "steps", label: "How it goes", edit: "settings" }, { id: "write", label: "Contact box", edit: "words" }],
  work: [{ id: "projects", label: "Projects", edit: "project" }],
  creative: [{ id: "contents", label: "Links to each part", edit: "category" }, { id: "campaigns", label: "Creative projects", edit: "project" }, { id: "photos", label: "Your photographs", edit: "photo" }],
  gallery: [{ id: "walk", label: "The walk", edit: "exhibit" }],
  life: [{ id: "interests", label: "Life and hobbies", edit: "interest" }],
  tools: [{ id: "desk", label: "The papers", edit: "tool" }],
  pov: [{ id: "shelves", label: "Blog sections and posts", edit: "shelf" }],
};

/** Puts a page in her order. Parts she hasn’t placed yet, such as a new section, keep their usual place after the ones before them. */
export function arrange(usual: readonly string[], placed: readonly Placed[]): Placed[] {
  const known = placed.filter((p, i) => usual.includes(p.id) && placed.findIndex((x) => x.id === p.id) === i).map((p) => ({ id: p.id, hidden: p.hidden }));
  usual.forEach((id, i) => {
    if (known.some((p) => p.id === id)) return;
    const before = usual.slice(0, i).reverse().find((b) => known.some((p) => p.id === b));
    known.splice(before ? known.findIndex((p) => p.id === before) + 1 : 0, 0, { id, hidden: false });
  });
  return known;
}
/** How a section of her own is named among the parts. */
export const sectionPart = (slug: string) => `section:${slug}`;

export type SectionLayout = "text" | "image-left" | "image-right" | "gallery" | "quote";

/** A block that can be added to the end of any page. */
export interface Section {
  slug: string;
  page: string;
  title: string;
  body: string;
  layout: SectionLayout;
  images: readonly Shot[];
  /** A short clip that plays by itself, silently. It stands where the picture would. */
  videos: readonly Clip[];
  linkLabel: string;
  linkHref: string;
}

export interface NavItem {
  href: string;
  label: string;
}

/** Pages with their own design. Their words can change; their addresses can’t. */
export const BUILT_IN = ["home", "about", "work", "creative", "life", "tools", "pov", "services", "gallery"] as const;
/** Addresses a new page can’t take. */
export const RESERVED: readonly string[] = [...BUILT_IN, "studio", "api", "newsletter", "en", "ar"];

export const hrefOf = (slug: string) => (slug === "home" ? "/" : `/${slug}`);
