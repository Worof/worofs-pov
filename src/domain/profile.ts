import type { ExternalLink, Shot } from "./project";

export interface Role {
  title: string;
  place: string;
  when: string;
  did: string;
}

export interface Interest {
  id: string;
  title: string;
  story: string;
  image?: Shot;
  link?: ExternalLink;
}

export interface ToolNote {
  id: string;
  title: string;
  paper: "lined" | "kraft" | "grid" | "sticky" | "news";
  tools: readonly string[];
}

export interface Photo extends Shot {
  title: string;
}

export interface Profile {
  name: string;
  email: string;
  location: string;
  links: { linkedin: string; github: string; instagram: string; blog: string };
  roles: readonly Role[];
  education: readonly { title: string; place: string; when?: string }[];
  interests: readonly Interest[];
  tools: readonly ToolNote[];
  photos: readonly Photo[];
}
