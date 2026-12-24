export type IssueBlock =
  | { type: "p" | "h2" | "callout"; html: string }
  | { type: "ul" | "ol" | "flow"; items: string[] }
  | { type: "steps"; title: string; items: string[] };

export interface IssueSource {
  title: string;
  url: string;
  note: string;
}

export interface Issue {
  slug: string;
  number: number;
  title: string;
  titleEn: string;
  excerpt: string;
  topic: string;
  blocks: IssueBlock[];
  question: string;
  sources: IssueSource[];
}
