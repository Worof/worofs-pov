import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle";
import { site } from "@/content/site";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { issueRepository } from "@/repositories";
import styles from "./pov.module.css";

export const metadata: Metadata = { title: "The newsletter", description: `Worof’s POV: ${site.tagline}` };

export default async function PovPage() {
  const issues = await issueRepository.all();
  return (
    <>
      <PageTitle title="Worof’s POV, the newsletter">
        <p>{site.tagline}</p>
        <p>The most useful ideas live between disciplines. Each issue picks one, asks why it matters, and leaves you with something to try. Written in Egyptian Arabic, with its sources.</p>
      </PageTitle>
      <section className={`wrap ${styles.list}`}>
        {issues.map((i) => (
          <ShutterLink key={i.slug} href={`/pov/${i.slug}`} className={styles.front} lang="ar" dir="rtl">
            <b className={styles.no}>{i.number.toLocaleString("ar-EG")}</b>
            <div><h2 lang="ar">{i.title}</h2><p>{i.excerpt}</p><p lang="en" dir="ltr" className={styles.en}>{i.titleEn}</p></div>
          </ShutterLink>
        ))}
      </section>
    </>
  );
}
