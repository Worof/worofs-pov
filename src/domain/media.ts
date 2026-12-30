export interface Shot {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** When the picture is a piece of work of its own: its name, what it is, and where to see it. */
  title?: string;
  text?: string;
  href?: string;
  label?: string;
}

/** A document people can open, such as a paper. */
export interface Paper {
  name: string;
  src: string;
}

export interface Clip {
  title: string;
  src: string;
  poster: string;
  width: number;
  height: number;
  text?: string;
  href?: string;
  label?: string;
}

export interface ExternalLink {
  label: string;
  href: string;
}

/** A company or label Worof worked with. Its logo is stored once and used wherever the brand appears. */
export interface Brand {
  slug: string;
  title: string;
  href: string;
  logo?: Shot;
  /** True for schools and projects, which are not names she worked with. */
  offStrip?: boolean;
}
