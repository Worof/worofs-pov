import type { Metadata } from "next";
import type { BUILT_IN } from "@/domain/page";
import { pageRepository } from ".";

type BuiltIn = (typeof BUILT_IN)[number];

/** Built-in pages always exist: the copy inside the site stands in if one is missing. */
export const builtInPage = async (slug: BuiltIn) => (await pageRepository.bySlug(slug))!;

export const metadataFor = async (slug: BuiltIn): Promise<Metadata> => {
  const page = await builtInPage(slug);
  return { title: page.menuLabel || page.title, description: page.description || undefined };
};
