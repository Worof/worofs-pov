import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseView } from "@/features/projects/CaseView";
import styles from "@/features/projects/case.module.css";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic, readSlug } from "@/lib/text";
import { projectRepository } from "@/repositories";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await projectRepository.all()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await projectRepository.bySlug(readSlug((await params).slug));
  return p ? { title: p.title, description: p.summary, openGraph: p.shots[0] ? { title: p.title, description: p.summary, images: [p.shots[0].src] } : undefined } : {};
}

export default async function CasePage({ params }: Props) {
  const slug = readSlug((await params).slug);
  const [p, near, categories] = await Promise.all([projectRepository.bySlug(slug), projectRepository.neighbours(slug), projectRepository.categories()]);
  if (!p) notFound();
  return (
    <>
      <CaseView project={p} categories={categories} />
      {near && (
        <div className="wrap">
          <nav className={styles.near} aria-label="More projects">
            <ShutterLink href={`/work/${near.previous.slug}`}><span>Previous</span><b lang={isArabic(near.previous.title) ? "ar" : undefined}>{near.previous.title}</b></ShutterLink>
            <ShutterLink href={`/work/${near.next.slug}`}><span>Next</span><b lang={isArabic(near.next.title) ? "ar" : undefined}>{near.next.title}</b></ShutterLink>
          </nav>
        </div>
      )}
    </>
  );
}
