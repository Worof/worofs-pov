import { Fragment, type ReactNode } from "react";
import { arrange, PARTS, sectionPart, type SitePage } from "@/domain/page";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { SectionView } from "./SectionView";

/** Everything below a page’s title, in the order Worof gave it: the page’s own parts and the sections she added. */
export async function Parts({ page, lang, own = {} }: { page: SitePage; lang: Lang; own?: Readonly<Record<string, ReactNode>> }) {
  const sections = await content(lang).pages.sections(page.slug);
  const hers = new Map(sections.map((s) => [sectionPart(s.slug), <SectionView key={s.slug} section={s} />]));
  const usual = [...(PARTS[page.slug] ?? []).map((p) => p.id), ...hers.keys()];
  return arrange(usual, page.parts).filter((p) => !p.hidden).map(({ id }) => <Fragment key={id}>{own[id] ?? hers.get(id)}</Fragment>);
}
