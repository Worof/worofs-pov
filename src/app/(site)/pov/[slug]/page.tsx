import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { IssueView } from "@/features/pov/IssueView";
import { readSlug } from "@/lib/text";
import { issueRepository, profileRepository } from "@/repositories";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await issueRepository.all()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await issueRepository.bySlug(readSlug((await params).slug));
  return i ? { title: i.title, description: i.excerpt, openGraph: i.image ? { title: i.title, description: i.excerpt, images: [i.image.src] } : undefined } : {};
}

export default async function IssuePage({ params }: Props) {
  const [issue, settings] = await Promise.all([issueRepository.bySlug(readSlug((await params).slug)), profileRepository.settings()]);
  if (!issue) notFound();
  if (issue.elsewhere) redirect(issue.elsewhere);
  return <IssueView issue={issue} linkedin={settings.linkedin} newsletter={settings.newsletterLink} />;
}
