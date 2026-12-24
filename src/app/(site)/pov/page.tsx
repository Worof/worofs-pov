import { Intro } from "@/components/ui/Intro";
import styles from "@/features/pov/pov.module.css";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { issueRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

export const generateMetadata = () => metadataFor("pov");

export default async function PovPage() {
  const [page, issues] = await Promise.all([builtInPage("pov"), issueRepository.all()]);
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
      <Sections page="pov" />
    </>
  );
}
