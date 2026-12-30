import Image from "next/image";
import { LoopClip } from "@/components/ui/LoopClip";
import { Markdown } from "@/components/ui/Markdown";
import type { Section } from "@/domain/page";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import styles from "./sections.module.css";

export function SectionView({ section: s }: { section: Section }) {
  const ar = isArabic(s.title || s.body);
  const beside = s.layout === "image-left" || s.layout === "image-right";
  return (
    <section id={s.slug} className={`wrap ${styles.section}`} data-layout={s.layout} lang={ar ? "ar" : undefined} dir={ar ? "rtl" : undefined}>
      <div className={styles.words}>
        {s.title && <h2 lang={ar ? "ar" : undefined}>{s.title}</h2>}
        {s.body && <div className={styles.body}><Markdown text={s.body} /></div>}
        {s.linkLabel && s.linkHref && (s.linkHref.startsWith("/") ? <ShutterLink className="btn" href={s.linkHref}>{s.linkLabel}</ShutterLink> : <a className="btn" href={s.linkHref}>{s.linkLabel}</a>)}
      </div>
      {s.videos[0] && <div className={styles.images}><LoopClip clip={s.videos[0]} /></div>}
      {!s.videos[0] && s.images.length > 0 && s.layout !== "quote" && (
        <div className={styles.images}>
          {(beside ? s.images.slice(0, 1) : s.images).map((i) => <Image key={i.src} src={i.src} alt={i.alt} width={i.width} height={i.height} sizes={beside ? "(max-width: 860px) 92vw, 45vw" : "(max-width: 700px) 92vw, 640px"} style={beside ? undefined : { flex: `${i.width / i.height} 1 ${(i.width / i.height) * 240}px`, maxWidth: Math.min(i.width, 1200) }} />)}
        </div>
      )}
    </section>
  );
}
