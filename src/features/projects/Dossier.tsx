import type { Project } from "@/domain/project";
import { BrandMark } from "@/components/ui/BrandMark";
import { ShutterLink } from "@/features/transition/ShutterLink";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { langOf } from "@/lib/text";
import { best } from "./pick";
import { Pieces, Reels } from "./Pieces";
import styles from "./Dossier.module.css";

/** One creative project on the Creative page: whose it is, what it was, its best pieces, and the way to the rest. */
export function Dossier({ project: p, lang }: { project: Project; lang: Lang }) {
  const t = words(lang);
  const { videos, shots, total, more } = best(p);
  // Each piece carries its own button, so the header only shows what no piece links to.
  const own = new Set([...shots, ...videos].map((x) => x.href));
  const links = p.links.filter((l) => !own.has(l.href));
  return (
    <article className={styles.dossier} id={p.slug}>
      <header>
        <div>
          <h3 lang={langOf(p.title)}><ShutterLink href={`/work/${p.slug}`}>{p.title}</ShutterLink></h3>
          <p className={styles.kind}>{[p.kind, p.year].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</p>
          {p.brands.length > 0 && <div className={styles.brands}>{p.brands.map((b) => <BrandMark key={b.slug} brand={b} />)}</div>}
        </div>
        <div className={styles.words}><p>{p.summary}</p><div className={styles.links}>{links.map((l) => <a key={l.href} className="btn" href={l.href} lang={langOf(l.label)}>{l.label}</a>)}{!more && <ShutterLink href={`/work/${p.slug}`} className="btn quiet">{t.fullStory}</ShutterLink>}</div></div>
      </header>
      <Reels videos={videos} name={p.title} />
      <Pieces shots={shots} />
      {more && <p className={styles.more}><ShutterLink href={`/work/${p.slug}`} className="btn quiet">{t.seePieces(total)}<span className="sr">: {p.title}</span></ShutterLink></p>}
    </article>
  );
}
