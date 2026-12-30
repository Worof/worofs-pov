import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Intro } from "@/components/ui/Intro";
import { Sections } from "@/features/sections/Sections";
import { readSlug } from "@/lib/text";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { addresses } from "@/repositories/page";

type Props = { params: Promise<{ lang: Lang; slug: string }> };
export const generateStaticParams = async () => (await content("en").pages.custom()).map(({ slug }) => ({ slug }));
const find = async (params: Props["params"]) => { const { lang, slug } = await params; return content(lang).pages.bySlug(readSlug(slug)); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await find(params);
  return page ? { title: page.title, description: page.description || undefined, alternates: addresses((await params).lang, `/${page.slug}`) } : {};
}

/** A page made in the studio: a title, an introduction and any number of sections. */
export default async function CustomPage({ params }: Props) {
  const page = await find(params);
  if (!page) notFound();
  return <><Intro page={page} /><Sections page={page.slug} lang={(await params).lang} /></>;
}
