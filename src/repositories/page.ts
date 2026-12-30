import type { Metadata } from "next";
import { type BUILT_IN, hrefOf } from "@/domain/page";
import { LANGS, localize, type Lang } from "@/i18n/lang";
import { content } from ".";

type BuiltIn = (typeof BUILT_IN)[number];

/** Built-in pages always exist: the copy inside the site stands in if one is missing. */
export const builtInPage = async (slug: BuiltIn, lang: Lang) => (await content(lang).pages.bySlug(slug))!;

/** Tells search engines where a page is, and where it is in the other language. */
export const addresses = (lang: Lang, path: string): Metadata["alternates"] => ({
  canonical: localize(lang, path),
  languages: { ...Object.fromEntries(LANGS.map((l) => [l, localize(l, path)])), "x-default": path },
});

export const metadataFor = async (slug: BuiltIn, params: Promise<{ lang: string }>): Promise<Metadata> => {
  const lang = (await params).lang as Lang;
  const page = await builtInPage(slug, lang);
  return { title: page.menuLabel || page.title, description: page.description || undefined, alternates: addresses(lang, hrefOf(slug)) };
};
