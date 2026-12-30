import type { Shot } from "./media";

export interface SitePage {
  slug: string;
  title: string;
  /** Markdown shown under the title. */
  intro: string;
  /** Used by search engines and link previews. */
  description: string;
  menuLabel: string;
  inMenu: boolean;
}

export type SectionLayout = "text" | "image-left" | "image-right" | "gallery" | "quote";

/** A block that can be added to the end of any page. */
export interface Section {
  slug: string;
  page: string;
  title: string;
  body: string;
  layout: SectionLayout;
  images: readonly Shot[];
  linkLabel: string;
  linkHref: string;
}

export interface NavItem {
  href: string;
  label: string;
}

/** Pages with their own design. Their words can change; their addresses can’t. */
export const BUILT_IN = ["home", "about", "work", "creative", "life", "tools", "pov", "services"] as const;
/** Addresses a new page can’t take. */
export const RESERVED: readonly string[] = [...BUILT_IN, "studio", "api", "newsletter", "en", "ar"];

export const hrefOf = (slug: string) => (slug === "home" ? "/" : `/${slug}`);
