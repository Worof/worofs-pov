import type { Shot } from "./media";
import type { Category, Project } from "./project";

/** A picture on the wall of the Gallery page. */
export interface Exhibit {
  slug: string;
  title: string;
  /** One line about it. */
  note: string;
  image: Shot;
  /** Where its story is told. */
  href: string;
  /** The stop it hangs at. Empty: wherever its page belongs. */
  stop?: string;
}

/** What stands at a stop, for people to play with. */
export const THING_NAMES = ["boat", "easel", "arcade", "robots", "guesser", "chart", "computer", "headset", "megaphone", "telescope", "flip", "coffee", "typewriter", "camera", "news", "toolbox", "phone"] as const;
export type Thing = (typeof THING_NAMES)[number];
/** What stands on the small islands the boat passes. */
export const DRAWING_NAMES = ["home", "campus", "solar", "letters", "megaphone", "shop", "robots", "jewel", "coffee", "light"] as const;
export type Drawing = (typeof DRAWING_NAMES)[number];

/** A stop on the walk: a sign, something to touch, and the pictures that belong to it. */
export interface Stop {
  slug: string;
  title: string;
  text: string;
  thing: Thing;
  /** A category whose projects hang here by themselves. */
  category: string;
  href: string;
  linkLabel: string;
  /** What the thing answers, one line each time it is touched. */
  says: readonly string[];
  /** A silent clip for the easel. */
  clip: string;
}

/** One part of the story told on the boat. */
export interface Chapter {
  slug: string;
  title: string;
  when: string;
  text: string;
  drawing: Drawing;
  href: string;
  linkLabel: string;
}

export interface Station { stop: Stop; pictures: readonly Exhibit[] }

/** How many pictures a category fills its stop to. Pictures she hung herself are never left out. */
const FULL = 4;
const bare = (href: string) => href.replace(/^\/ar(?=\/|$)/, "") || "/";

/** Puts every picture at its stop, then lets the projects of each category fill what is left of the wall. */
export function stations(stops: readonly Stop[], exhibits: readonly Exhibit[], projects: readonly Project[], categories: readonly Category[], lang: "en" | "ar"): Station[] {
  if (!stops.length) return [];
  const project = new Map(projects.map((p) => [`/work/${p.slug}`, p]));
  const home = (x: Exhibit) => {
    const p = project.get(bare(x.href));
    return stops.find((s) => s.slug === x.stop) ?? stops.find((s) => s.href && bare(s.href) === bare(x.href)) ?? stops.find((s) => s.category && p?.disciplines.includes(s.category)) ?? stops.find((s) => !s.category && s.thing === "camera") ?? stops[0]!;
  };
  const hung = new Map<string, Exhibit[]>(stops.map((s) => [s.slug, []])), taken = new Set(exhibits.map((x) => bare(x.href)));
  for (const x of exhibits) hung.get(home(x).slug)!.push(x);
  return stops.map((stop) => {
    const pictures = hung.get(stop.slug)!, category = categories.find((c) => c.slug === stop.category);
    if (stop.category) for (const p of projects) {
      if (pictures.length >= FULL) break;
      const href = `/work/${p.slug}`, image = p.shots[0];
      if (!image || taken.has(href) || !p.disciplines.includes(stop.category)) continue;
      taken.add(href);
      pictures.push({ slug: `project-${p.slug}`, title: p.title, note: p.kind, image, href: lang === "ar" ? `/ar${href}` : href });
    }
    return { stop: { ...stop, title: stop.title || category?.title || "", text: stop.text || category?.text || "" }, pictures };
  });
}
