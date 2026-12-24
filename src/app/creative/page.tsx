import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle";
import { ContactSheet } from "@/features/projects/ContactSheet";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { profileRepository, projectRepository } from "@/repositories";
import styles from "./creative.module.css";

export const metadata: Metadata = { title: "Creative", description: "Copy, scripts, campaigns, essays and photographs by Worof Ahmed." };

export default async function CreativePage() {
  const [projects, profile] = await Promise.all([projectRepository.byDiscipline("creative"), profileRepository.get()]);
  return (
    <>
      <PageTitle title="Brewed in two languages, directed till the last sip"><p>I write with strategy, direct with intent, and deliver in Arabic and English. Some of this was briefed. Some of it I couldn’t help.</p></PageTitle>
      <section className={`wrap ${styles.sheet}`} id="photos">
        <div><h2>Through my lens</h2><p>This isn’t client work. It’s an eye for a frame, a mood, a moment worth keeping. Move over the sheet to focus.</p><a className="btn" href={profile.links.instagram}>More on @worof_eyes</a></div>
        <ContactSheet photos={profile.photos} />
      </section>
      <section className="wrap" id="campaigns"><h2 className={styles.h}>Copy, scripts and campaigns</h2><div className={styles.grid}>{projects.map((p) => <ProjectCard key={p.slug} project={p} />)}</div></section>
    </>
  );
}
