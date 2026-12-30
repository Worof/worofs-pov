import Image from "next/image";
import { Line, Markdown } from "@/components/ui/Markdown";
import { Slides } from "@/components/ui/Slides";
import type { Issue } from "@/domain/issue";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { Subscribe } from "@/features/newsletter/Subscribe";
import { words, type Words } from "@/i18n/words";
import styles from "./pov.module.css";

/** One post, in its own language and direction. The studio's preview draws the same thing. */
export function IssueView({ issue, linkedin, newsletter, t = words(issue.lang) }: { issue: Issue; linkedin: string; newsletter: string; t?: Words }) {
  const { lang } = issue;
  return (
    <article className={`wrap ${styles.issue}`} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <header>{issue.number > 0 && <p className={styles.meta}>{t.issue(issue.number.toLocaleString(lang === "ar" ? "ar-EG" : "en"))}</p>}<h1 lang={lang}>{issue.title}</h1><p>{issue.excerpt}</p></header>
      {issue.slides.length > 0 ? <Slides slides={issue.slides} name={issue.title} t={{ slides: t.slides, previous: t.previous, following: t.following }} /> : issue.image && <Image className={styles.cover} src={issue.image.src} alt={issue.image.alt} width={issue.image.width} height={issue.image.height} sizes="(max-width: 1000px) 92vw, 960px" priority />}
      <div className={styles.text}>
        <Markdown text={issue.body} />
        {issue.elsewhere && <aside className={styles.ask}><p>{t.postPart(new URL(issue.elsewhere).hostname.replace(/^www\./, ""))}</p><a className="btn" href={issue.elsewhere} target="_blank" rel="noopener">{t.postFull}</a></aside>}
        {(issue.file || issue.paperLink) && <p><a className="btn" href={issue.file?.src ?? issue.paperLink} target="_blank" rel="noreferrer">{t.postPaper}{issue.file && " (PDF)"}</a></p>}
        {issue.question && <aside className={styles.ask}><h2 lang={lang}>{t.postAsk}</h2><p><Line text={issue.question} /></p>{linkedin && <a className="btn" href={linkedin}>{t.postReply}</a>}</aside>}
        {issue.sources.length > 0 && <><h2>{t.postSources}</h2><ul className={styles.sources}>{issue.sources.map((s) => <li key={s.url}><a href={s.url} dir="auto">{s.title}</a><span>{s.note}</span></li>)}</ul></>}
        <p><ShutterLink href="/pov">{t.postAll}</ShutterLink></p>
      </div>
      <div className={styles.end}><Subscribe lang={lang} go={t.subscribe} title={t.postJoin} text={t.postJoinText} link={newsletter} /></div>
    </article>
  );
}
