import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { BUILT_IN, hrefOf } from "@/domain/page";
import { issueRepository, pageRepository, projectRepository } from "@/repositories";
import { newsletterRepository } from "@/repositories/newsletters";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, issues, pages, letters] = await Promise.all([projectRepository.all(), issueRepository.all(), pageRepository.custom(), newsletterRepository.all()]);
  const paths = [...BUILT_IN.map(hrefOf), ...pages.map((p) => hrefOf(p.slug)), ...projects.map((p) => `/work/${p.slug}`), ...issues.filter((i) => !i.elsewhere).map((i) => `/pov/${i.slug}`), ...letters.map((l) => `/newsletter/${l.slug}`)];
  return paths.map((path) => ({ url: site.url + encodeURI(path) }));
}
