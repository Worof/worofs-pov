import type { Shot } from "./media";
import type { NavItem } from "./page";
import type { Area, HotspotId } from "./hotspot";

export interface HeaderBar {
  first: string;
  second: string;
  logo?: Shot;
  menu: readonly NavItem[];
  github: string;
  noLight: boolean;
  noSound: boolean;
  noLanguage: boolean;
}

export interface Hero {
  title: string;
  tagline: string;
  intro: string;
  start: string;
  startHref: string;
  /** The button that opens the walk. Empty for none. */
  play: string;
  image?: Shot;
  noBag: boolean;
  noBirds: boolean;
  /** Where she moved the title (as parts of the screen) and the objects (in the painting’s own pixels). */
  scene: { title?: { x: number; y: number }; areas: Readonly<Record<HotspotId, Area>> };
}

export interface FooterBar {
  title: string;
  email: string;
  columns: readonly { title: string; menu: boolean; links: readonly NavItem[] }[];
  line: string;
  note: string;
  logo?: Shot;
  noLogo: boolean;
  noBoat: boolean;
}

type Shade = "page" | "text" | "soft" | "coral" | "accent" | "raise";
/** Colours she changed. An empty one keeps the original. */
export type Look = { headings: "pixel" | "plain" } & Readonly<Record<Shade | `${Shade}Night`, string>>;
