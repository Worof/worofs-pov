import { BrandMark } from "@/components/ui/BrandMark";
import { Intro } from "@/components/ui/Intro";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Certificates } from "@/features/certificates/Certificates";
import { LivingWorof } from "@/features/character/LivingWorof";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./about.module.css";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("about", params);

export default async function AboutPage({ params }: Props) {
  const { lang } = await params;
  const t = words(lang);
  const { profile } = content(lang);
  const [page, settings, roles, education, certificates] = await Promise.all([builtInPage("about", lang), profile.settings(), profile.roles(), profile.education(), profile.certificates()]);
  return (
    <>
      <Intro page={page}>{settings.now && <p>{settings.now}</p>}</Intro>
      <section className={`wrap ${styles.path}`}>
        <div className={styles.figure}><LivingWorof alt={t.portrait} /></div>
        <div>
          <h2 data-fx="wipe">{t.howIGotHere}</h2>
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
        <h2 data-fx="wipe">{t.stillLearning}</h2>
        <ul>{education.map((e) => <li key={e.title + e.place}><b>{e.title}</b><span>{[e.place, e.when].filter(Boolean).join(", ")}</span></li>)}</ul>
        <p>{settings.languages}</p>
        <div className={styles.go}><ShutterLink className="btn" href="/services">{t.workWithMe}</ShutterLink><a className="btn quiet" href={`mailto:${settings.email}`}>{t.writeToMe}</a><ShutterLink className="btn quiet" href="/work">{t.seeWork}</ShutterLink></div>
      </section>
      <Sections page="about" lang={lang} />
    </>
  );
}
