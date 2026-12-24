import type { Shot } from "./media";

export interface IssueSource {
  title: string;
  url: string;
  note: string;
}

/** One post on the blog. `body` is Markdown. */
export interface Issue {
  slug: string;
  number: number;
  lang: "ar" | "en";
  title: string;
  titleEn: string;
  excerpt: string;
  topic: string;
  image?: Shot;
  body: string;
  question: string;
  sources: readonly IssueSource[];
}
