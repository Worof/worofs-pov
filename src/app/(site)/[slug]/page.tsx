import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Intro } from "@/components/ui/Intro";
import { Sections } from "@/features/sections/Sections";
import { readSlug } from "@/lib/text";
import { pageRepository } from "@/repositories";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await pageRepository.custom()).map(({ slug }) => ({ slug }));
const find = async (params: Props["params"]) => pageRepository.bySlug(readSlug((await params).slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await find(params);
  return page ? { title: page.title, description: page.description || undefined } : {};
}

/** A page made in the studio: a title, an introduction and any number of sections. */
export default async function CustomPage({ params }: Props) {
  const page = await find(params);
  if (!page) notFound();
  return <><Intro page={page} /><Sections page={page.slug} /></>;
}
