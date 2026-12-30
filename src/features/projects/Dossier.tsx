import type { Project } from "@/domain/project";
import { BrandMark } from "@/components/ui/BrandMark";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { isPiece, Pieces, Reels } from "./Pieces";
import styles from "./Dossier.module.css";

/** One creative project on the Creative page: whose it is, what it was, then every piece with its own button. */
export function Dossier({ project: p }: { project: Project }) {
  const lang = (s: string) => (isArabic(s) ? "ar" : undefined);
  // Each piece carries its own button, so the header only shows what no piece links to.
  const own = new Set([...p.shots, ...p.videos].map((x) => x.href));
  const links = p.links.filter((l) => !own.has(l.href));
  const shots = p.shots.some(isPiece) ? p.shots.filter(isPiece) : p.videos.length ? [] : p.shots;
  return (
    <article className={styles.dossier} id={p.slug}>
      <header>
        <div>
          <h3 lang={lang(p.title)}><ShutterLink href={`/work/${p.slug}`}>{p.title}</ShutterLink></h3>
          <p className={styles.kind}>{[p.kind, p.year].filter(Boolean).join(", ")}</p>
          {p.brands.length > 0 && <div className={styles.brands}>{p.brands.map((b) => <BrandMark key={b.slug} brand={b} />)}</div>}
        </div>
        <div className={styles.words}><p>{p.summary}</p><div className={styles.links}>{links.map((l) => <a key={l.href} className="btn" href={l.href} lang={lang(l.label)}>{l.label}</a>)}<ShutterLink href={`/work/${p.slug}`} className="btn quiet">The full story</ShutterLink></div></div>
      </header>
      <Reels videos={p.videos} name={p.title} />
      <Pieces shots={shots} />
    </article>
  );
}
