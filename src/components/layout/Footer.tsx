import { PixelIcon } from "@/components/ui/PixelIcon";
import { Wordmark } from "@/components/ui/Wordmark";
import type { NavItem } from "@/domain/page";
import type { Settings } from "@/domain/profile";
import { ShutterLink } from "@/features/transition/ShutterLink";
import styles from "./Footer.module.css";

/** Ten identical stepped waves, 200 units each: sliding by one hides the seam. */
const WATER = `M0 60V44${"h40v-10h20v-10h20v-10h40v10h20v10h20v10h40".repeat(10)}V60Z`;

export function Footer({ settings: s, menu }: { settings: Settings; menu: readonly NavItem[] }) {
  const elsewhere = [["LinkedIn", s.linkedin], ["GitHub", s.github], ["Instagram", s.instagram], ["SugarFreeTalks", s.blog]].filter(([, href]) => href);
  return (
    <footer className={styles.footer} id="contact">
      <svg className={styles.wave} viewBox="0 0 1600 60" shapeRendering="crispEdges" preserveAspectRatio="none" aria-hidden="true">
        <path d={WATER} />
      </svg>
      <span className={styles.boat} aria-hidden="true"><PixelIcon name="boat" /></span>
      <span className={styles.fish} aria-hidden="true"><PixelIcon name="fish" /></span>
      <div className={`wrap ${styles.in}`}>
        <h2>{s.footerLine}</h2>
        <a className={styles.mail} href={`mailto:${s.email}`}>{s.email}</a>
        <div className={styles.cols}>
          <ul>{elsewhere.map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
          <ul>{menu.map((n) => <li key={n.href}>{n.href.startsWith("/") ? <ShutterLink href={n.href}>{n.label}</ShutterLink> : <a href={n.href} target="_blank" rel="noopener">{n.label}</a>}</li>)}</ul>
          <div className={styles.sign}><Wordmark /><p>{s.tagline}</p></div>
        </div>
      </div>
    </footer>
  );
}
