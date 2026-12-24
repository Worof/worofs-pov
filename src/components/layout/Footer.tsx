import { Wordmark } from "@/components/ui/Wordmark";
import { nav, site } from "@/content/site";
import type { Profile } from "@/domain/profile";
import { ShutterLink } from "@/features/transition/ShutterLink";
import styles from "./Footer.module.css";

export function Footer({ profile }: { profile: Profile }) {
  const { links } = profile;
  return (
    <footer className={styles.footer} id="contact">
      <svg className={styles.wave} viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40Q100 10 200 40T400 40T600 40T800 40T1000 40T1200 40T1400 40T1600 40T1800 40T2000 40V61H0Z" />
      </svg>
      <div className={`wrap ${styles.in}`}>
        <h2>Warning: working with me may cause actual engagement.</h2>
        <a className={styles.mail} href={`mailto:${profile.email}`}>{profile.email}</a>
        <div className={styles.cols}>
          <ul>
            <li><a href={links.linkedin}>LinkedIn</a></li>
            <li><a href={links.github}>GitHub</a></li>
            <li><a href={links.instagram}>Instagram</a></li>
            <li><a href={links.blog}>SugarFreeTalks</a></li>
          </ul>
          <ul>{nav.map((n) => <li key={n.href}><ShutterLink href={n.href}>{n.label}</ShutterLink></li>)}</ul>
          <div className={styles.sign}><Wordmark /><p>{site.tagline}</p></div>
        </div>
      </div>
    </footer>
  );
}
