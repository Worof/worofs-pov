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

/** A company or label Worof worked with. Its logo is stored once and used wherever the brand appears. */
export interface Brand {
  slug: string;
  title: string;
  href: string;
  logo?: Shot;
}
