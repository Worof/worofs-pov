import Image from "next/image";
import { Intro } from "@/components/ui/Intro";
import { iconOf, PixelIcon } from "@/components/ui/PixelIcon";
import { arrange, type Issue } from "@/domain/issue";
import { Subscribe } from "@/features/newsletter/Subscribe";
import styles from "@/features/pov/shelves.module.css";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("pov", params);

function PostCard({ post: i, lang }: { post: Issue; lang: Lang }) {
  const look = { className: styles.post, lang: i.lang, dir: i.lang === "ar" ? "rtl" : "ltr", "data-picture": i.image && !i.number ? true : undefined } as const;
  const inside = (
    <>
      {i.number > 0 ? <b className={styles.no}>{i.number.toLocaleString(i.lang === "ar" ? "ar-EG" : "en")}</b> : i.image && <Image src={i.image.src} alt="" width={i.image.width} height={i.image.height} sizes="(max-width: 560px) 86vw, 260px" />}
      <span><h3 lang={i.lang}>{i.title}</h3><p>{i.excerpt}</p>{i.lang === "ar" && i.titleEn && <p lang="en" dir="ltr" className={styles.en}>{i.titleEn}</p>}{i.elsewhere && <p className={styles.en}>{words(lang).on(new URL(i.elsewhere).hostname.replace(/^www\./, ""))}</p>}</span>
    </>
  );
  return i.elsewhere ? <a href={i.elsewhere} {...look}>{inside}</a> : <ShutterLink href={`/pov/${i.slug}`} {...look}>{inside}</ShutterLink>;
}

/** The blog as shelves. Each one, its order and its words come from the studio. */
export default async function PovPage({ params }: Props) {
  const { lang } = await params;
  const t = words(lang);
  const { profile, issues } = content(lang);
  const [page, posts, shelves, settings] = await Promise.all([builtInPage("pov", lang), issues.all(), issues.shelves(), profile.settings()]);
  const { on, loose } = arrange(shelves, posts);
  const full = shelves.map((s) => ({ ...s, posts: on.get(s.slug) ?? [] }));
  return (
    <>
      <Intro page={page} />
      {full.length > 1 && <nav className={`wrap ${styles.map}`} aria-label={t.blogSections}><ul>{full.map((s) => <li key={s.slug}><a href={`#${s.slug}`}><PixelIcon name={iconOf(s.icon)} /><span lang={isArabic(s.title) ? "ar" : undefined}>{s.title}</span></a></li>)}</ul></nav>}
      {full.map((s) => (
        <section key={s.slug} id={s.slug} className={`wrap ${styles.shelf}`} aria-labelledby={`${s.slug}-title`}>
          <header data-fx="hop"><PixelIcon name={iconOf(s.icon)} /><div><h2 id={`${s.slug}-title`} lang={isArabic(s.title) ? "ar" : undefined}>{s.title}</h2>{s.text && <p>{s.text}</p>}</div></header>
          {s.posts.length > 0 && (
            <div className={styles.posts}>
              {s.posts.map((p) => <PostCard key={p.slug} post={p} lang={lang} />)}
            </div>
          )}
          {s.posts.length === 0 && <p className={styles.empty}>{t.emptyShelf}</p>}
          {s.newsletter && <div className={styles.join}><Subscribe lang={lang} title={settings.newsletterTitle} text={settings.newsletterText} link={settings.newsletterLink} /></div>}
        </section>
      ))}
      {loose.length > 0 && <section className={`wrap ${styles.shelf}`} aria-label={full.length ? t.morePosts : t.posts}>{full.length > 0 && <header><PixelIcon name="page" /><div><h2>{t.loose}</h2></div></header>}<div className={styles.posts}>{loose.map((p) => <PostCard key={p.slug} post={p} lang={lang} />)}</div></section>}
      {!full.some((s) => s.newsletter) && <div className={`wrap ${styles.shelf}`}><Subscribe lang={lang} title={settings.newsletterTitle} text={settings.newsletterText} link={settings.newsletterLink} /></div>}
      <Sections page="pov" lang={lang} />
    </>
  );
}
