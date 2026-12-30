import { Intro } from "@/components/ui/Intro";
import { ToolDesk } from "@/features/projects/ToolDesk";
import { Parts } from "@/features/sections/Parts";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("tools", params);

export default async function ToolsPage({ params }: Props) {
  const { lang } = await params;
  const { profile } = content(lang);
  const [page, tools] = await Promise.all([builtInPage("tools", lang), profile.tools()]);
  return <><Intro page={page} /><Parts page={page} lang={lang} own={{ desk: <section className="wrap"><ToolDesk notes={tools} /></section> }} /></>;
}
