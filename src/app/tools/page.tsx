import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle";
import { ToolDesk } from "@/features/projects/ToolDesk";
import { profileRepository } from "@/repositories";

export const metadata: Metadata = { title: "Tools", description: "The languages, frameworks and creative tools Worof Ahmed works with." };

export default async function ToolsPage() {
  const { tools } = await profileRepository.get();
  return (
    <>
      <PageTitle title="Pens, papers and PyTorch"><p>My desk, sorted by what I’m trying to do. Pick up a paper and move it if it’s in your way.</p></PageTitle>
      <section className="wrap"><ToolDesk notes={tools} /></section>
    </>
  );
}
