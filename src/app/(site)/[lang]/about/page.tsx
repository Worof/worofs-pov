import Image from "next/image";
import { BrandMark } from "@/components/ui/BrandMark";
import { Intro } from "@/components/ui/Intro";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Certificates } from "@/features/certificates/Certificates";
import { LivingWorof } from "@/features/character/LivingWorof";
import { Write } from "@/features/contact/Write";
import { Parts } from "@/features/sections/Parts";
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
  const t = await content(lang).frame.words();
  const { profile } = content(lang);
  const [page, settings, roles, education, certificates] = await Promise.all([builtInPage("about", lang), profile.settings(), profile.roles(), profile.education(), profile.certificates()]);
  return (
    <>
      <Intro page={page}>{settings.now && <p>{settings.now}</p>}</Intro>
      <Parts page={page} lang={lang} own={{
      path: <section className={`wrap ${styles.path}`}>
        <div className={styles.figure}>{page.image ? <Image src={page.image.src} alt={page.image.alt} width={page.image.width} height={page.image.height} sizes="330px" /> : <LivingWorof alt={t.portrait} />}</div>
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
      </section>,
      certificates: <Certificates all={certificates} />,
      school: <section className={`wrap ${styles.school}`}>
        <h2 data-fx="wipe">{t.stillLearning}</h2>
        <ul>{education.map((e) => <li key={e.title + e.place}><b>{e.title}</b><span>{[e.place, e.when].filter(Boolean).join(", ")}</span></li>)}</ul>
        <p>{settings.languages}</p>
        <div className={styles.go}><ShutterLink className="btn" href="/services">{t.workWithMe}</ShutterLink><Write className="btn quiet" email={settings.email}>{t.writeToMe}</Write><ShutterLink className="btn quiet" href="/work">{t.seeWork}</ShutterLink></div>
      </section>,
      }} />
    </>
  );
}
