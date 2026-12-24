import { pageRepository } from "@/repositories";
import { SectionView } from "./SectionView";

/** Every section Worof has added to a page, in her order. */
export async function Sections({ page }: { page: string }) {
  const sections = await pageRepository.sections(page);
  return sections.map((s) => <SectionView key={s.slug} section={s} />);
}
