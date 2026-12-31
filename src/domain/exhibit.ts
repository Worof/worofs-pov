import type { Shot } from "./media";

/** A picture on the wall of the Gallery page. */
export interface Exhibit {
  slug: string;
  title: string;
  /** One line about it. */
  note: string;
  image: Shot;
  /** Where its story is told. */
  href: string;
}
