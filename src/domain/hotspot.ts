import type { Shot } from "./media";

/** The address of an object. The painting’s own are papers, laptop, me, camera, coffee and pens. */
export type HotspotId = string;

/** A place on the painting, in its own pixels. */
export interface Area { x: number; y: number; w: number; h: number }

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
  /** Empty: the icon with the object’s own name. */
  icon: string;
  peek: readonly PeekItem[];
}
