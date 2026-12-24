import { Intro } from "@/components/ui/Intro";
import { Subscribe } from "@/features/newsletter/Subscribe";
import styles from "@/features/pov/pov.module.css";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { issueRepository, profileRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

export const generateMetadata = () => metadataFor("pov");

export default async function PovPage() {
  const [page, issues, settings] = await Promise.all([builtInPage("pov"), issueRepository.all(), profileRepository.settings()]);
  return (
    <>
      <Intro page={page} />
      <section className={`wrap ${styles.list}`}>
        {issues.map((i) => (
          <ShutterLink key={i.slug} href={`/pov/${i.slug}`} className={styles.front} lang={i.lang} dir={i.lang === "ar" ? "rtl" : "ltr"}>
            {i.number > 0 && <b className={styles.no}>{i.number.toLocaleString(i.lang === "ar" ? "ar-EG" : "en")}</b>}
            <div><h2 lang={i.lang}>{i.title}</h2><p>{i.excerpt}</p>{i.lang === "ar" && i.titleEn && <p lang="en" dir="ltr" className={styles.en}>{i.titleEn}</p>}</div>
          </ShutterLink>
        ))}
      </section>
      <div className={`wrap ${styles.join}`}><Subscribe title={settings.newsletterTitle} text={settings.newsletterText} /></div>
      <Sections page="pov" />
    </>
  );
}
