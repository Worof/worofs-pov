import Image from "next/image";
import { Intro } from "@/components/ui/Intro";
import { ContactSheet } from "@/features/projects/ContactSheet";
import { Dossier } from "@/features/projects/Dossier";
import { Parts } from "@/features/sections/Parts";
import { ShutterLink } from "@/features/transition/ShutterLink";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./creative.module.css";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("creative", params);

export default async function CreativePage({ params }: Props) {
  const { lang } = await params;
  const t = await content(lang).frame.words();
  const { projects: reader, profile } = content(lang);
  const [page, groups, photos, settings] = await Promise.all([builtInPage("creative", lang), reader.groups("creative"), profile.photos(), profile.settings()]);
  const parts = [...groups.map(({ category: c }) => ({ slug: c.slug, title: c.title })), ...(photos.length ? [{ slug: "photos", title: t.photographs }] : [])];
  return (
    <>
      <Intro page={page}><p><ShutterLink className="btn" href="/gallery">{t.goGallery}</ShutterLink></p></Intro>
      <Parts page={page} lang={lang} own={{
      contents: parts.length > 1 && <nav className={`wrap ${styles.parts}`} aria-label={t.onThisPage}>{parts.map((p) => <a key={p.slug} href={`#${p.slug}`}>{p.title}</a>)}</nav>,
      campaigns: <div id="campaigns">
        {groups.map(({ category: c, projects }) => (
          <section key={c.slug} className={`wrap ${styles.part}`} id={c.slug}>
            <div className={styles.head} data-picture={!!c.image || undefined}>
              <div><h2 data-fx="wipe">{c.title}</h2>{c.text && <p>{c.text}</p>}</div>
              {c.image && <Image src={c.image.src} alt={c.image.alt} width={c.image.width} height={c.image.height} sizes="(max-width: 820px) 92vw, 560px" />}
            </div>
            {projects.map((p) => <Dossier key={p.slug} project={p} lang={lang} t={t} />)}
          </section>
        ))}
      </div>,
      photos: photos.length > 0 && (
        <section className={`wrap ${styles.sheet}`} id="photos">
          <div><h2 data-fx="wipe">{t.lens}</h2><p>{t.lensText}</p>{settings.instagram && <a className="btn" href={settings.instagram}>{t.moreInstagram}</a>}</div>
          <ContactSheet photos={photos} />
        </section>
      ),
      }} />
    </>
  );
}
