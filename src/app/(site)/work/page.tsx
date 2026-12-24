import { Suspense } from "react";
import { Intro } from "@/components/ui/Intro";
import { ProjectWall } from "@/features/projects/ProjectWall";
import { Sections } from "@/features/sections/Sections";
import { projectRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

export const generateMetadata = () => metadataFor("work");

export default async function WorkPage() {
  const [page, projects, categories] = await Promise.all([builtInPage("work"), projectRepository.all(), projectRepository.categories()]);
  return <><Intro page={page} /><section className="wrap"><Suspense><ProjectWall projects={projects} categories={categories} /></Suspense></section><Sections page="work" /></>;
}
