import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { SectionView } from "./SectionView";

/** Every section Worof has added to a page, in her order. */
export async function Sections({ page, lang }: { page: string; lang: Lang }) {
  const sections = await content(lang).pages.sections(page);
  return sections.map((s) => <SectionView key={s.slug} section={s} />);
}
