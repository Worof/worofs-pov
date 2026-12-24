import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle";
import { LivingWorof } from "@/features/character/LivingWorof";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { profileRepository } from "@/repositories";
import styles from "./about.module.css";

export const metadata: Metadata = { title: "About", description: "How Worof Ahmed went from computer engineering to leading content teams and building AI." };

export default async function AboutPage() {
  const profile = await profileRepository.get();
  return (
    <>
      <PageTitle title="Everything, and everything in between">
        <p>I’m Worof, an Egyptian girl from {profile.location.split(",")[0]}, on the Nile. I love making things and I love not knowing how to make them yet.</p>
        <p>Some weeks that’s a product page. Some weeks it’s a multi-agent system. The job title changes. The habit doesn’t: find the question, learn what it needs, build the clearest answer.</p>
      </PageTitle>
      <section className={`wrap ${styles.path}`}>
        <div className={styles.figure}><LivingWorof alt="Illustration of Worof in a sage hijab and dark coat, holding a coffee" /></div>
        <div>
          <h2>How I got here</h2>
          <ol>
            {profile.roles.map((r) => (
              <li key={r.title + r.place}><p className={styles.when}>{r.when}</p><h3>{r.title}</h3><p className={styles.place}>{r.place}</p><p>{r.did}</p></li>
            ))}
          </ol>
        </div>
      </section>
      <section className={`wrap ${styles.school}`}>
        <h2>Still learning</h2>
        <ul>{profile.education.map((e) => <li key={e.title}><b>{e.title}</b><span>{e.place}{e.when ? `, ${e.when}` : ""}</span></li>)}</ul>
        <p>I work in Arabic, my first language, and in English.</p>
        <div className={styles.go}><a className="btn" href={`mailto:${profile.email}`}>Write to me</a><ShutterLink className="btn quiet" href="/work">See the work</ShutterLink></div>
      </section>
    </>
  );
}
