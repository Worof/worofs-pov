import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/content/site";
import { forEveryone, withoutNames } from "@/features/newsletter/email";
import { Letter } from "@/features/newsletter/Letter";
import styles from "@/features/newsletter/past.module.css";
import { Subscribe } from "@/features/newsletter/Subscribe";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { readSlug } from "@/lib/text";
import { profileRepository } from "@/repositories";
import { newsletterRepository } from "@/repositories/newsletters";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await newsletterRepository.all()).map(({ slug }) => ({ slug }));
const find = async (params: Props["params"]) => newsletterRepository.bySlug(readSlug((await params).slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await find(params);
  return i ? { title: withoutNames(i.subject), description: withoutNames(i.preheader) || undefined } : {};
}

/** One past issue, exactly as it arrived in people's inboxes. */
export default async function PastIssue({ params }: Props) {
  const [issue, settings] = await Promise.all([find(params), profileRepository.settings()]);
  if (!issue) notFound();
  return (
    <article className={`wrap ${styles.letter}`}>
      <p className={styles.back}><ShutterLink href="/newsletter">All issues</ShutterLink></p>
      <Letter title={withoutNames(issue.subject)} slug={issue.slug} html={forEveryone({ ...issue, on_site: false }, site.url)} />
      <div className={styles.join}><Subscribe title={settings.newsletterTitle} text={settings.newsletterText} /></div>
    </article>
  );
}
