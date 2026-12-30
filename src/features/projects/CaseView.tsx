import type { Category, Project } from "@/domain/project";
import { BrandMark } from "@/components/ui/BrandMark";
import { Slides } from "@/components/ui/Slides";
import { Markdown } from "@/components/ui/Markdown";
import { Typed } from "@/features/effects/Typed";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { words, type Words } from "@/i18n/words";
import type { Lang } from "@/i18n/lang";
import { langOf } from "@/lib/text";
import { Cover } from "./Cover";
import { categoryHref } from "./filter";
import { Gallery } from "./Gallery";
import { isPiece } from "./pick";
import { Pieces, Reels } from "./Pieces";
import styles from "./case.module.css";

/** One project, start to finish. The studio's preview draws the same thing. */
export function CaseView({ project: p, categories, lang = "en", t = words(lang) }: { project: Project; categories: readonly Category[]; lang?: Lang; t?: Words }) {
  return (
    <article className="wrap">
      <header className={styles.top}>
        <div>
          <h1 lang={langOf(p.title)}>{p.title}</h1>
          <p className={styles.kind}>{[p.kind, p.year].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</p>
          <p className={styles.summary}>{p.summary}</p>
          {p.links.length > 0 && <div className={styles.links}>{p.links.map((l, i) => <a key={l.href} className={`btn ${i ? "quiet" : ""}`} href={l.href} lang={langOf(l.label)}>{l.label}</a>)}</div>}
          {p.brands.length > 0 && <div className={styles.brands}>{p.brands.map((b) => <BrandMark key={b.slug} brand={b} />)}</div>}
        </div>
        <div data-fx="load"><Cover project={p} priority /></div>
      </header>
      {p.question && <blockquote className={styles.question}><Typed text={p.question} /></blockquote>}
      <Reels videos={p.videos} name={p.title} />
      <div className={styles.body} data-first={(!p.question && !p.videos.length) || undefined}>
        {p.did.length > 0 && <section><h2>{t.whatIDid}</h2><ul>{p.did.map((d) => <li key={d}>{d}</li>)}</ul></section>}
        {p.outcome && <section><h2>{t.whereItGot}</h2><p>{p.outcome}</p></section>}
        <aside>
          {p.stack.length > 0 && <><h2>{t.madeWith}</h2><p>{p.stack.join(lang === "ar" ? "، " : ", ")}</p></>}
          <p className={styles.tags}>{categories.filter((c) => p.disciplines.includes(c.slug)).map((c) => <ShutterLink key={c.slug} href={categoryHref(c)}>{c.title}</ShutterLink>)}</p>
        </aside>
      </div>
      {p.story.length > 0 && (
        <div className={styles.story}>
          {p.story.map((s) => <section key={s.title} data-fx="hop"><h2 lang={langOf(s.title)}>{s.title}</h2><div><Markdown text={s.text} /></div></section>)}
        </div>
      )}
      <Slides slides={p.slides} name={p.title} t={{ slides: t.slides, previous: t.previous, following: t.following }} />
      <Pieces shots={p.shots.filter(isPiece)} />
      <Gallery shots={p.shots.filter((s) => !isPiece(s))} />
    </article>
  );
}
