import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DISCIPLINE_LABEL } from "@/domain/project";
import { Cover } from "@/features/projects/Cover";
import { Gallery } from "@/features/projects/Gallery";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { projectRepository } from "@/repositories";
import styles from "./case.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = async () => (await projectRepository.all()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await projectRepository.bySlug((await params).slug);
  return p ? { title: p.title, description: p.summary } : {};
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const [p, near] = await Promise.all([projectRepository.bySlug(slug), projectRepository.neighbours(slug)]);
  if (!p) notFound();
  const lang = isArabic(p.title) ? "ar" : undefined;
  return (
    <article className="wrap">
      <header className={styles.top}>
        <div>
          <h1 lang={lang}>{p.title}</h1>
          <p className={styles.kind}>{p.kind}, {p.year}</p>
          <p className={styles.summary}>{p.summary}</p>
          {p.links.length > 0 && <div className={styles.links}>{p.links.map((l, i) => <a key={l.href} className={`btn ${i ? "quiet" : ""}`} href={l.href} lang={isArabic(l.label) ? "ar" : undefined}>{l.label}</a>)}</div>}
        </div>
        <Cover project={p} priority />
      </header>
      <blockquote className={styles.question}>{p.question}</blockquote>
      <div className={styles.body}>
        <section><h2>What I did</h2><ul>{p.did.map((d) => <li key={d}>{d}</li>)}</ul></section>
        <section><h2>Where it got to</h2><p>{p.outcome}</p></section>
        <aside>
          <h2>Made with</h2><p>{p.stack.join(", ")}</p>
          <p className={styles.tags}>{p.disciplines.map((d) => <ShutterLink key={d} href={`/work?show=${d}`}>{DISCIPLINE_LABEL[d]}</ShutterLink>)}</p>
        </aside>
      </div>
      <Gallery shots={p.shots} />
      {near && (
        <nav className={styles.near} aria-label="More projects">
          <ShutterLink href={`/work/${near.previous.slug}`}><span>Previous</span><b lang={isArabic(near.previous.title) ? "ar" : undefined}>{near.previous.title}</b></ShutterLink>
          <ShutterLink href={`/work/${near.next.slug}`}><span>Next</span><b lang={isArabic(near.next.title) ? "ar" : undefined}>{near.next.title}</b></ShutterLink>
        </nav>
      )}
    </article>
  );
}
