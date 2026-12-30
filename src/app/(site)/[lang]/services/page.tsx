import { Intro } from "@/components/ui/Intro";
import { iconOf, PixelIcon } from "@/components/ui/PixelIcon";
import type { Service } from "@/domain/service";
import { Write } from "@/features/contact/Write";
import { Parts } from "@/features/sections/Parts";
import { CopyEmail } from "@/features/services/CopyEmail";
import { ShutterLink } from "@/features/transition/ShutterLink";
import type { Lang } from "@/i18n/lang";
import type { Words } from "@/i18n/words";
import { langOf } from "@/lib/text";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./services.module.css";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("services", params);

function Offer({ service: s, email, booking, lang, t }: { service: Service; email: string; booking: string; lang: Lang; t: Words }) {
  return (
    <article id={s.slug} className={styles.offer} data-fx="hop">
      <header><PixelIcon name={iconOf(s.icon)} /><h3>{s.title}</h3></header>
      <p>{s.text}</p>
      {s.includes.length > 0 && <div><h4>{t.youGet}</h4><ul>{s.includes.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <footer>
        {s.proof.length > 0 && <p className={styles.proof}>{t.seeIt} {s.proof.map((p, i) => <span key={p.slug}>{i > 0 && (lang === "ar" ? "، " : ", ")}<ShutterLink href={`/work/${p.slug}`} lang={langOf(p.title)}>{p.title}</ShutterLink></span>)}</p>}
        {/* Advice starts with a conversation; work starts with a message. */}
        {s.kind === "advice" && booking ? <a className="btn quiet" href={booking} target="_blank" rel="noopener">{t.book}<span className="sr">: {s.title}</span></a> : <Write className="btn quiet" email={email} about={s.title} subject={t.subject(s.title)}>{t.ask}<span className="sr">: {s.title}</span></Write>}
      </footer>
    </article>
  );
}

/** What people can hire Worof for. Every word comes from the studio, under Services and Site details. */
export default async function ServicesPage({ params }: Props) {
  const { lang } = await params;
  const t = await content(lang).frame.words();
  const { profile, services: offers } = content(lang);
  const [page, all, settings] = await Promise.all([builtInPage("services", lang), offers.all(), profile.settings()]);
  const parts = [{ kind: "service", title: t.services, text: "" }, { kind: "advice", title: t.advice, text: t.adviceText }].map((p) => ({ ...p, offers: all.filter((s) => s.kind === p.kind) })).filter((p) => p.offers.length);
  return (
    <>
      <Intro page={page}><div className={styles.go}>{settings.booking && <a className="btn" href={settings.booking} target="_blank" rel="noopener">{t.book}</a>}<Write className={settings.booking ? "btn quiet" : "btn"} email={settings.email}>{t.writeToMe}</Write></div></Intro>
      <Parts page={page} lang={lang} own={{
      ...Object.fromEntries(parts.map((p) => [p.kind, (
        <section key={p.kind} id={p.kind} className={`wrap ${styles.part}`} aria-labelledby={`${p.kind}-title`}>
          <div className={styles.head}><h2 id={`${p.kind}-title`} data-fx="wipe">{p.title}</h2>{p.text && <p>{p.text}</p>}</div>
          <div className={styles.offers}>{p.offers.map((s) => <Offer key={s.slug} service={s} email={settings.email} booking={settings.booking} lang={lang} t={t} />)}</div>
        </section>
      )])),
      steps: settings.steps.length > 0 && (
        <section className={`wrap ${styles.part}`} aria-labelledby="steps-title">
          <div className={styles.head}><h2 id="steps-title" data-fx="wipe">{t.steps}</h2></div>
          <ol className={styles.steps}>{settings.steps.map((s) => <li key={s.title} data-fx="hop"><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
        </section>
      ),
      write: <section className="wrap" id="write">
        <div className={styles.write}>
          <PixelIcon name="letter" />
          <div><h2>{t.contactTitle}</h2><p>{t.contactText}</p><p className={styles.mail} dir="ltr">{settings.email}</p>
            <div className={styles.go}>{settings.booking && <a className="btn" href={settings.booking} target="_blank" rel="noopener">{t.book}</a>}<Write className={settings.booking ? "btn quiet" : "btn"} email={settings.email}>{t.writeToMe}</Write><CopyEmail email={settings.email} />{settings.linkedin && <a className="btn quiet" href={settings.linkedin} target="_blank" rel="noopener">{t.onLinkedin}</a>}</div>
          </div>
        </div>
      </section>,
      }} />
    </>
  );
}
