import { Suspense } from "react";
import { Intro } from "@/components/ui/Intro";
import { ProjectWall } from "@/features/projects/ProjectWall";
import { Parts } from "@/features/sections/Parts";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("work", params);

export default async function WorkPage({ params }: Props) {
  const { lang } = await params;
  const { projects: reader } = content(lang);
  const [page, groups] = await Promise.all([builtInPage("work", lang), reader.groups("work")]);
  return <><Intro page={page} /><Parts page={page} lang={lang} own={{ projects: <section className="wrap"><Suspense><ProjectWall groups={groups} /></Suspense></section> }} /></>;
}
