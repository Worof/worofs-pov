import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/ui/PageTitle";
import { ProjectWall } from "@/features/projects/ProjectWall";
import { projectRepository } from "@/repositories";

export const metadata: Metadata = { title: "Work", description: "Projects by Worof Ahmed in AI, engineering, data science, creative work and strategy." };

export default async function WorkPage() {
  const projects = await projectRepository.all();
  return (
    <>
      <PageTitle title="Everything on my laptop"><p>Apps, agents, models, brands and billboards. Each one started with a question, so that’s where each page starts too.</p></PageTitle>
      <section className="wrap"><Suspense><ProjectWall projects={projects} /></Suspense></section>
    </>
  );
}
