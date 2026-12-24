import { PixelIcon } from "@/components/ui/PixelIcon";
import styles from "./Subscribe.module.css";

const GO = { en: "Subscribe", ar: "اشترك" } as const;

/** Leads to the sign-up form at Brevo. Its address is in the studio, under Site details; without one there is nothing to show. */
export function Subscribe({ title, text, link, lang = "en" }: { title: string; text: string; link: string; lang?: "en" | "ar" }) {
  if (!link) return null;
  return (
    <section className={styles.box} id="subscribe" aria-label={title} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <PixelIcon name="letter" className={styles.icon} />
      <div className={styles.words}><h2 lang={lang}>{title}</h2><p>{text}</p></div>
      <a className="btn" href={link} target="_blank" rel="noopener">{GO[lang]}</a>
    </section>
  );
}
