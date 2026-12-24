import Image from "next/image";
import { Intro } from "@/components/ui/Intro";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { SPRITES, type Sprite } from "@/components/ui/sprites";
import { arrange, type Issue } from "@/domain/issue";
import { Subscribe } from "@/features/newsletter/Subscribe";
import { withoutNames } from "@/features/newsletter/email";
import styles from "@/features/pov/shelves.module.css";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { issueRepository, profileRepository } from "@/repositories";
import { newsletterRepository } from "@/repositories/newsletters";
import { builtInPage, metadataFor } from "@/repositories/page";

export const generateMetadata = () => metadataFor("pov");

const iconOf = (name: string): Sprite => (name in SPRITES ? (name as Sprite) : "book");

function PostCard({ post: i }: { post: Issue }) {
  const look = { className: styles.post, lang: i.lang, dir: i.lang === "ar" ? "rtl" : "ltr", "data-picture": i.image && !i.number ? true : undefined } as const;
  const inside = (
    <>
      {i.number > 0 ? <b className={styles.no}>{i.number.toLocaleString(i.lang === "ar" ? "ar-EG" : "en")}</b> : i.image && <Image src={i.image.src} alt="" width={i.image.width} height={i.image.height} sizes="(max-width: 560px) 86vw, 260px" />}
      <span><h3 lang={i.lang}>{i.title}</h3><p>{i.excerpt}</p>{i.lang === "ar" && i.titleEn && <p lang="en" dir="ltr" className={styles.en}>{i.titleEn}</p>}{i.elsewhere && <p className={styles.en}>On {new URL(i.elsewhere).hostname.replace(/^www\./, "")}</p>}</span>
    </>
  );
  return i.elsewhere ? <a href={i.elsewhere} {...look}>{inside}</a> : <ShutterLink href={`/pov/${i.slug}`} {...look}>{inside}</ShutterLink>;
}

/** The blog as shelves. Each one, its order and its words come from the studio. */
export default async function PovPage() {
  const [page, posts, shelves, letters, settings] = await Promise.all([builtInPage("pov"), issueRepository.all(), issueRepository.shelves(), newsletterRepository.all(), profileRepository.settings()]);
  const { on, loose } = arrange(shelves, posts);
  const titles = new Set(posts.map((p) => p.title.trim()));
  const full = shelves.map((s) => ({ ...s, posts: on.get(s.slug) ?? [], letters: s.newsletter ? letters.filter((l) => !titles.has(withoutNames(l.subject).trim())) : [] }));
  return (
    <>
      <Intro page={page} />
      {full.length > 1 && <nav className={`wrap ${styles.map}`} aria-label="Blog sections"><ul>{full.map((s) => <li key={s.slug}><a href={`#${s.slug}`}><PixelIcon name={iconOf(s.icon)} /><span lang={isArabic(s.title) ? "ar" : undefined}>{s.title}</span></a></li>)}</ul></nav>}
      {full.map((s) => (
        <section key={s.slug} id={s.slug} className={`wrap ${styles.shelf}`} aria-labelledby={`${s.slug}-title`}>
          <header data-fx="hop"><PixelIcon name={iconOf(s.icon)} /><div><h2 id={`${s.slug}-title`} lang={isArabic(s.title) ? "ar" : undefined}>{s.title}</h2>{s.text && <p>{s.text}</p>}</div></header>
          {s.posts.length + s.letters.length > 0 && (
            <div className={styles.posts}>
              {s.letters.map((l) => <ShutterLink key={l.slug} href={`/newsletter/${l.slug}`} className={styles.post} lang={l.lang} dir={l.lang === "ar" ? "rtl" : "ltr"}><span><h3 lang={l.lang}>{withoutNames(l.subject)}</h3><p>{withoutNames(l.preheader)}</p></span></ShutterLink>)}
              {s.posts.map((p) => <PostCard key={p.slug} post={p} />)}
            </div>
          )}
          {s.posts.length + s.letters.length === 0 && <p className={styles.empty}>Nothing on this shelf yet.</p>}
          {s.newsletter && <div className={styles.join}><Subscribe title={settings.newsletterTitle} text={settings.newsletterText} /></div>}
        </section>
      ))}
      {loose.length > 0 && <section className={`wrap ${styles.shelf}`} aria-label={full.length ? "More posts" : "Posts"}>{full.length > 0 && <header><PixelIcon name="page" /><div><h2>Loose pages</h2></div></header>}<div className={styles.posts}>{loose.map((p) => <PostCard key={p.slug} post={p} />)}</div></section>}
      {!full.some((s) => s.newsletter) && <div className={`wrap ${styles.shelf}`}><Subscribe title={settings.newsletterTitle} text={settings.newsletterText} /></div>}
      <Sections page="pov" />
    </>
  );
}
