import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { IssueBlock } from "@/domain/issue";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { issueRepository, profileRepository } from "@/repositories";
import styles from "../pov.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = async () => (await issueRepository.all()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await issueRepository.bySlug((await params).slug);
  return i ? { title: i.title, description: i.excerpt } : {};
}

/** The HTML here is Worof's own newsletter text, reduced to strong and em when it was imported. */
const Html = ({ as: Tag, html, className }: { as: "p" | "h2" | "li"; html: string; className?: string }) => <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;

function Block({ block }: { block: IssueBlock }) {
  switch (block.type) {
    case "p": return <Html as="p" html={block.html} />;
    case "h2": return <Html as="h2" html={block.html} />;
    case "callout": return <Html as="p" html={block.html} className={styles.callout} />;
    case "ul": return <ul>{block.items.map((x) => <Html key={x} as="li" html={x} />)}</ul>;
    case "ol": return <ol>{block.items.map((x) => <Html key={x} as="li" html={x} />)}</ol>;
    case "flow": return <ol className={styles.flow} dir="ltr" lang="en">{block.items.map((x) => <li key={x}>{x}</li>)}</ol>;
    case "steps": return <><p><strong>{block.title}</strong></p><ol className={styles.flow}>{block.items.map((x) => <li key={x}>{x}</li>)}</ol></>;
  }
}

export default async function IssuePage({ params }: Props) {
  const [issue, profile] = await Promise.all([issueRepository.bySlug((await params).slug), profileRepository.get()]);
  if (!issue) notFound();
  return (
    <article className={`wrap ${styles.issue}`} lang="ar" dir="rtl">
      <header><p className={styles.meta}>العدد {issue.number.toLocaleString("ar-EG")}</p><h1 lang="ar">{issue.title}</h1><p>{issue.excerpt}</p></header>
      <div className={styles.text}>
        {issue.blocks.map((b, i) => <Block key={i} block={b} />)}
        <aside className={styles.ask}><h2 lang="ar">سؤال ليك</h2><Html as="p" html={issue.question} /><a className="btn" href={profile.links.linkedin}>نكمّل على LinkedIn</a></aside>
        <h2>مصادر وقراءة أكتر</h2>
        <ul className={styles.sources}>{issue.sources.map((s) => <li key={s.url}><a href={s.url} dir="ltr" lang="en">{s.title}</a><span>{s.note}</span></li>)}</ul>
        <p><ShutterLink href="/pov">كل الأعداد</ShutterLink></p>
      </div>
    </article>
  );
}
