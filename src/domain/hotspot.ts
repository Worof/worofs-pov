import type { Shot } from "./media";

export type HotspotId = "papers" | "laptop" | "me" | "camera" | "coffee" | "pens";

export interface PeekItem {
  title: string;
  note: string;
  href: string;
  image?: Shot;
}

/** What an object in the home scene says and where it leads. Where it sits on the painting is the scene's business. */
export interface Hotspot {
  slug: HotspotId;
  /** Read out by screen readers and shown under the viewfinder. */
  label: string;
  href: string;
  title: string;
  peek: readonly PeekItem[];
}
