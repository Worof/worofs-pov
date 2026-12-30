import Image from "next/image";
import { Intro } from "@/components/ui/Intro";
import { ContactSheet } from "@/features/projects/ContactSheet";
import { Dossier } from "@/features/projects/Dossier";
import { Sections } from "@/features/sections/Sections";
import { profileRepository, projectRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./creative.module.css";

export const generateMetadata = () => metadataFor("creative");

export default async function CreativePage() {
  const [page, groups, photos, settings] = await Promise.all([builtInPage("creative"), projectRepository.groups("creative"), profileRepository.photos(), profileRepository.settings()]);
  const parts = [...groups.map(({ category: c }) => ({ slug: c.slug, title: c.title })), ...(photos.length ? [{ slug: "photos", title: "Photographs" }] : [])];
  return (
    <>
      <Intro page={page} />
      {parts.length > 1 && <nav className={`wrap ${styles.parts}`} aria-label="On this page">{parts.map((p) => <a key={p.slug} href={`#${p.slug}`}>{p.title}</a>)}</nav>}
      <div id="campaigns">
        {groups.map(({ category: c, projects }) => (
          <section key={c.slug} className={`wrap ${styles.part}`} id={c.slug}>
            <div className={styles.head} data-picture={!!c.image || undefined}>
              <div><h2 data-fx="wipe">{c.title}</h2>{c.text && <p>{c.text}</p>}</div>
              {c.image && <Image src={c.image.src} alt={c.image.alt} width={c.image.width} height={c.image.height} sizes="(max-width: 820px) 92vw, 560px" />}
            </div>
            {projects.map((p) => <Dossier key={p.slug} project={p} />)}
          </section>
        ))}
      </div>
      {photos.length > 0 && (
        <section className={`wrap ${styles.sheet}`} id="photos">
          <div><h2 data-fx="wipe">Through my lens</h2><p>This isn’t client work. It’s an eye for a frame, a mood, a moment worth keeping. Pick a frame to focus.</p>{settings.instagram && <a className="btn" href={settings.instagram}>More on Instagram</a>}</div>
          <ContactSheet photos={photos} />
        </section>
      )}
      <Sections page="creative" />
    </>
  );
}
