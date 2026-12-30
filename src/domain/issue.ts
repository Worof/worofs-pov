import type { Paper, Shot } from "./media";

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
  /** The section of the Blog page it stands in. */
  shelf: string;
  file?: Paper;
  paperLink: string;
  /** Where the full piece was published, if not here. This page then holds a part of it. */
  elsewhere: string;
  image?: Shot;
  /** Pages of a carousel. A post that has them shows them in place of its cover. */
  slides: readonly Shot[];
  body: string;
  question: string;
  sources: readonly IssueSource[];
}

/** One section of the Blog page. */
export interface Shelf {
  slug: string;
  title: string;
  text: string;
  icon: string;
  newsletter: boolean;
}

/** Which posts stand on which shelf. A post whose shelf was deleted is never lost: it goes to the end. */
export function arrange<P extends Pick<Issue, "shelf" | "number">>(shelves: readonly Shelf[], posts: readonly P[]): { on: Map<string, P[]>; loose: P[] } {
  const on = new Map(shelves.map((s) => [s.slug, [] as P[]]));
  const letters = shelves.find((s) => s.newsletter)?.slug ?? "";
  const loose: P[] = [];
  for (const p of posts) (on.get(p.shelf) ?? (p.number > 0 ? on.get(letters) : undefined) ?? loose).push(p);
  return { on, loose };
}
