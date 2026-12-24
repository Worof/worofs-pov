import { Intro } from "@/components/ui/Intro";
import { ContactSheet } from "@/features/projects/ContactSheet";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { Sections } from "@/features/sections/Sections";
import { profileRepository, projectRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./creative.module.css";

export const generateMetadata = () => metadataFor("creative");

export default async function CreativePage() {
  const [page, projects, photos, settings] = await Promise.all([builtInPage("creative"), projectRepository.byDiscipline("creative"), profileRepository.photos(), profileRepository.settings()]);
  return (
    <>
      <Intro page={page} />
      {photos.length > 0 && (
        <section className={`wrap ${styles.sheet}`} id="photos">
          <div><h2 data-fx="wipe">Through my lens</h2><p>This isn’t client work. It’s an eye for a frame, a mood, a moment worth keeping. Pick a frame to focus.</p>{settings.instagram && <a className="btn" href={settings.instagram}>More on Instagram</a>}</div>
          <ContactSheet photos={photos} />
        </section>
      )}
      <section className="wrap" id="campaigns"><h2 className={styles.h} data-fx="wipe">Copy, scripts and campaigns</h2><div className={styles.grid}>{projects.map((p) => <ProjectCard key={p.slug} project={p} />)}</div></section>
      <Sections page="creative" />
    </>
  );
}
