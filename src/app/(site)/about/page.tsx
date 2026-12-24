import { BrandMark } from "@/components/ui/BrandMark";
import { Intro } from "@/components/ui/Intro";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Certificates } from "@/features/certificates/Certificates";
import { LivingWorof } from "@/features/character/LivingWorof";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { profileRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./about.module.css";

export const generateMetadata = () => metadataFor("about");

export default async function AboutPage() {
  const [page, settings, roles, education, certificates] = await Promise.all([builtInPage("about"), profileRepository.settings(), profileRepository.roles(), profileRepository.education(), profileRepository.certificates()]);
  return (
    <>
      <Intro page={page}>{settings.now && <p>{settings.now}</p>}</Intro>
      <section className={`wrap ${styles.path}`}>
        <div className={styles.figure}><LivingWorof alt="Illustration of Worof in a sage hijab and dark coat, holding a coffee" /></div>
        <div>
          <h2 data-fx="wipe">How I got here</h2>
          <ol>
            {roles.map((r) => (
              <li key={r.title + r.place + r.when} data-fx="checkpoint">
                <span className={styles.flag} aria-hidden="true"><PixelIcon name="flag" /></span>
                <p className={styles.when}>{r.when}</p>
                <div className={styles.role}><div><h3>{r.title}</h3><p className={styles.place}>{r.place}</p></div>{r.brand?.logo && <BrandMark brand={r.brand} />}</div>
                <p>{r.did}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <Certificates all={certificates} />
      <section className={`wrap ${styles.school}`}>
        <h2 data-fx="wipe">Still learning</h2>
        <ul>{education.map((e) => <li key={e.title + e.place}><b>{e.title}</b><span>{[e.place, e.when].filter(Boolean).join(", ")}</span></li>)}</ul>
        <p>{settings.languages}</p>
        <div className={styles.go}><a className="btn" href={`mailto:${settings.email}`}>Write to me</a><ShutterLink className="btn quiet" href="/work">See the work</ShutterLink></div>
      </section>
      <Sections page="about" />
    </>
  );
}
