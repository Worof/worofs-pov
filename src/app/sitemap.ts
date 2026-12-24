import type { MetadataRoute } from "next";
import { nav, site } from "@/content/site";
import { issueRepository, projectRepository } from "@/repositories";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, issues] = await Promise.all([projectRepository.all(), issueRepository.all()]);
  return [...nav.map((n) => n.href), ...projects.map((p) => `/work/${p.slug}`), ...issues.map((i) => `/pov/${i.slug}`)].map((path) => ({ url: site.url + path }));
}
