import type { Category, Project } from "@/domain/project";
import { BrandMark } from "@/components/ui/BrandMark";
import { Markdown } from "@/components/ui/Markdown";
import { Typed } from "@/features/effects/Typed";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { Cover } from "./Cover";
import { Gallery } from "./Gallery";
import styles from "./case.module.css";

const lang = (s: string) => (isArabic(s) ? "ar" : undefined);

/** One project, start to finish. The studio's preview draws the same thing. */
export function CaseView({ project: p, categories }: { project: Project; categories: readonly Category[] }) {
  return (
    <article className="wrap">
      <header className={styles.top}>
        <div>
          <h1 lang={lang(p.title)}>{p.title}</h1>
          <p className={styles.kind}>{[p.kind, p.year].filter(Boolean).join(", ")}</p>
          <p className={styles.summary}>{p.summary}</p>
          {p.links.length > 0 && <div className={styles.links}>{p.links.map((l, i) => <a key={l.href} className={`btn ${i ? "quiet" : ""}`} href={l.href} lang={lang(l.label)}>{l.label}</a>)}</div>}
          {p.brands.length > 0 && <div className={styles.brands}>{p.brands.map((b) => <BrandMark key={b.slug} brand={b} />)}</div>}
        </div>
        <div data-fx="load"><Cover project={p} priority /></div>
      </header>
      {p.question && <blockquote className={styles.question}><Typed text={p.question} /></blockquote>}
      {p.videos.length > 0 && (
        <div className={styles.videos}>
          {p.videos.map((v) => <figure key={v.src} data-fx="hop"><video controls playsInline preload="none" poster={v.poster || undefined} width={v.width} height={v.height} aria-label={v.title || p.title}><source src={v.src} /></video>{v.title && <figcaption lang={lang(v.title)}>{v.title}</figcaption>}</figure>)}
        </div>
      )}
      <div className={styles.body} data-first={(!p.question && !p.videos.length) || undefined}>
        {p.did.length > 0 && <section><h2>What I did</h2><ul>{p.did.map((d) => <li key={d}>{d}</li>)}</ul></section>}
        {p.outcome && <section><h2>Where it got to</h2><p>{p.outcome}</p></section>}
        <aside>
          {p.stack.length > 0 && <><h2>Made with</h2><p>{p.stack.join(", ")}</p></>}
          <p className={styles.tags}>{categories.filter((c) => p.disciplines.includes(c.slug)).map((c) => <ShutterLink key={c.slug} href={`/work?show=${c.slug}`}>{c.title}</ShutterLink>)}</p>
        </aside>
      </div>
      {p.story.length > 0 && (
        <div className={styles.story}>
          {p.story.map((s) => <section key={s.title} data-fx="hop"><h2 lang={lang(s.title)}>{s.title}</h2><div><Markdown text={s.text} /></div></section>)}
        </div>
      )}
      <Gallery shots={p.shots} />
    </article>
  );
}
