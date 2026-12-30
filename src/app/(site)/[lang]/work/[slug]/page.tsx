import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseView } from "@/features/projects/CaseView";
import styles from "@/features/projects/case.module.css";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic, readSlug } from "@/lib/text";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { content } from "@/repositories";
import { addresses } from "@/repositories/page";

type Props = { params: Promise<{ lang: Lang; slug: string }> };
export const generateStaticParams = async () => (await content("en").projects.all()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = await content(lang).projects.bySlug(readSlug(slug));
  return p ? { title: p.title, description: p.summary, alternates: addresses(lang, `/work/${p.slug}`), openGraph: p.shots[0] ? { title: p.title, description: p.summary, images: [p.shots[0].src] } : undefined } : {};
}

export default async function CasePage({ params }: Props) {
  const { lang, slug: typed } = await params;
  const slug = readSlug(typed);
  const t = words(lang);
  const { projects } = content(lang);
  const [p, near, categories] = await Promise.all([projects.bySlug(slug), projects.neighbours(slug), projects.categories()]);
  if (!p) notFound();
  return (
    <>
      <CaseView project={p} categories={categories} lang={lang} />
      <div className="wrap">
        <aside className={styles.want}><div><h2>{t.wantOne}</h2><p>{t.wantOneText}</p></div><ShutterLink className="btn" href="/services">{t.workWithMe}</ShutterLink></aside>
      </div>
      {near && (
        <div className="wrap">
          <nav className={styles.near} aria-label={t.moreProjects}>
            <ShutterLink href={`/work/${near.previous.slug}`}><span>{t.previous}</span><b lang={isArabic(near.previous.title) ? "ar" : undefined}>{near.previous.title}</b></ShutterLink>
            <ShutterLink href={`/work/${near.next.slug}`}><span>{t.following}</span><b lang={isArabic(near.next.title) ? "ar" : undefined}>{near.next.title}</b></ShutterLink>
          </nav>
        </div>
      )}
    </>
  );
}
