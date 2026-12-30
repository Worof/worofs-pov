import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { IssueView } from "@/features/pov/IssueView";
import { readSlug } from "@/lib/text";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";

type Props = { params: Promise<{ lang: Lang; slug: string }> };
export const generateStaticParams = async () => (await content("en").issues.all()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const i = await content(lang).issues.bySlug(readSlug(slug));
  return i ? { title: i.title, description: i.excerpt, alternates: { canonical: `/pov/${i.slug}` }, openGraph: i.image ? { title: i.title, description: i.excerpt, images: [i.image.src] } : undefined } : {};
}

export default async function IssuePage({ params }: Props) {
  const { lang, slug } = await params;
  const { issues, profile } = content(lang);
  const [issue, settings] = await Promise.all([issues.bySlug(readSlug(slug)), profile.settings()]);
  if (!issue) notFound();
  if (issue.elsewhere) redirect(issue.elsewhere);
  return <IssueView issue={issue} linkedin={settings.linkedin} newsletter={settings.newsletterLink} t={await content(issue.lang).frame.words()} />;
}
