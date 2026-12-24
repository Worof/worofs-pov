import { Wordmark } from "@/components/ui/Wordmark";
import type { NavItem } from "@/domain/page";
import type { Settings } from "@/domain/profile";
import { ShutterLink } from "@/features/transition/ShutterLink";
import styles from "./Footer.module.css";

export function Footer({ settings: s, menu }: { settings: Settings; menu: readonly NavItem[] }) {
  const elsewhere = [["LinkedIn", s.linkedin], ["GitHub", s.github], ["Instagram", s.instagram], ["SugarFreeTalks", s.blog]].filter(([, href]) => href);
  return (
    <footer className={styles.footer} id="contact">
      <svg className={styles.wave} viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40Q100 10 200 40T400 40T600 40T800 40T1000 40T1200 40T1400 40T1600 40T1800 40T2000 40V61H0Z" />
      </svg>
      <div className={`wrap ${styles.in}`}>
        <h2>{s.footerLine}</h2>
        <a className={styles.mail} href={`mailto:${s.email}`}>{s.email}</a>
        <div className={styles.cols}>
          <ul>{elsewhere.map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
          <ul>{menu.map((n) => <li key={n.href}><ShutterLink href={n.href}>{n.label}</ShutterLink></li>)}</ul>
          <div className={styles.sign}><Wordmark /><p>{s.tagline}</p></div>
        </div>
      </div>
    </footer>
  );
}
