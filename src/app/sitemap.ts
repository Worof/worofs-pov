import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { BUILT_IN, hrefOf } from "@/domain/page";
import { LANGS, localize } from "@/i18n/lang";
import { content } from "@/repositories";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const read = content("en");
  const [projects, issues, pages] = await Promise.all([read.projects.all(), read.issues.all(), read.pages.custom()]);
  const paths = [...BUILT_IN.map(hrefOf), ...pages.map((p) => hrefOf(p.slug)), ...projects.map((p) => `/work/${p.slug}`)];
  const at = (path: string) => site.url + encodeURI(path);
  // A post is written in one language, so it has one address. Everything else has two.
  return [
    ...paths.flatMap((path) => LANGS.map((lang) => ({ url: at(localize(lang, path)), alternates: { languages: Object.fromEntries(LANGS.map((l) => [l, at(localize(l, path))])) } }))),
    ...issues.filter((i) => !i.elsewhere).map((i) => ({ url: at(`/pov/${i.slug}`) })),
  ];
}
