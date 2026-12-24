import { Intro } from "@/components/ui/Intro";
import { ToolDesk } from "@/features/projects/ToolDesk";
import { Sections } from "@/features/sections/Sections";
import { profileRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

export const generateMetadata = () => metadataFor("tools");

export default async function ToolsPage() {
  const [page, tools] = await Promise.all([builtInPage("tools"), profileRepository.tools()]);
  return <><Intro page={page} /><section className="wrap"><ToolDesk notes={tools} /></section><Sections page="tools" /></>;
}
