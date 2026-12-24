import Image from "next/image";
import { Line, Markdown } from "@/components/ui/Markdown";
import type { Issue } from "@/domain/issue";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { Subscribe } from "@/features/newsletter/Subscribe";
import styles from "./pov.module.css";

const WORDS = {
  ar: { issue: (n: number) => `العدد ${n.toLocaleString("ar-EG")}`, ask: "سؤال ليك", reply: "نكمّل على LinkedIn", sources: "مصادر وقراءة أكتر", paper: "اقرأ الورقة", all: "كل المدونة", join: "العدد الجاي يوصلك", joinText: "فكرة واحدة من بين التسويق والـ AI والهندسة، وحاجة تجربها بنفسك." },
  en: { issue: (n: number) => `Issue ${n}`, ask: "A question for you", reply: "Continue on LinkedIn", sources: "Sources and further reading", paper: "Open the paper", all: "All posts", join: "Get the next issue", joinText: "One idea from between marketing, AI and engineering, and something to try with it." },
} as const;

/** One post, in its own language and direction. The studio's preview draws the same thing. */
export function IssueView({ issue, linkedin, newsletter }: { issue: Issue; linkedin: string; newsletter: string }) {
  const { lang } = issue;
  const t = WORDS[lang];
  return (
    <article className={`wrap ${styles.issue}`} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <header>{issue.number > 0 && <p className={styles.meta}>{t.issue(issue.number)}</p>}<h1 lang={lang}>{issue.title}</h1><p>{issue.excerpt}</p></header>
      {issue.image && <Image className={styles.cover} src={issue.image.src} alt={issue.image.alt} width={issue.image.width} height={issue.image.height} sizes="(max-width: 1000px) 92vw, 960px" priority />}
      <div className={styles.text}>
        <Markdown text={issue.body} />
        {(issue.file || issue.paperLink) && <p><a className="btn" href={issue.file?.src ?? issue.paperLink} target="_blank" rel="noreferrer">{t.paper}{issue.file && " (PDF)"}</a></p>}
        {issue.question && <aside className={styles.ask}><h2 lang={lang}>{t.ask}</h2><p><Line text={issue.question} /></p>{linkedin && <a className="btn" href={linkedin}>{t.reply}</a>}</aside>}
        {issue.sources.length > 0 && <><h2>{t.sources}</h2><ul className={styles.sources}>{issue.sources.map((s) => <li key={s.url}><a href={s.url} dir="auto">{s.title}</a><span>{s.note}</span></li>)}</ul></>}
        <p><ShutterLink href="/pov">{t.all}</ShutterLink></p>
      </div>
      <div className={styles.end}><Subscribe lang={lang} title={t.join} text={t.joinText} link={newsletter} /></div>
    </article>
  );
}
