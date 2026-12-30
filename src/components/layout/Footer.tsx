/* eslint-disable @next/next/no-img-element -- a small logo that may be an SVG or was uploaded a second ago */
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Wordmark } from "@/components/ui/Wordmark";
import type { FooterBar } from "@/domain/frame";
import { ShutterLink } from "@/features/transition/ShutterLink";
import styles from "./Footer.module.css";

/** Ten identical stepped waves, 200 units each: sliding by one hides the seam. */
const WATER = `M0 60V44${"h40v-10h20v-10h20v-10h40v10h20v10h20v10h40".repeat(10)}V60Z`;

export function Footer({ bar: f }: { bar: FooterBar }) {
  return (
    <footer className={styles.footer} id="contact">
      <svg className={styles.wave} viewBox="0 0 1600 60" shapeRendering="crispEdges" preserveAspectRatio="none" aria-hidden="true">
        <path d={WATER} />
      </svg>
      {!f.noBoat && <><span className={styles.boat} aria-hidden="true"><PixelIcon name="boat" /></span><span className={styles.fish} aria-hidden="true"><PixelIcon name="fish" /></span></>}
      <div className={`wrap ${styles.in}`}>
        {f.title && <h2>{f.title}</h2>}
        {f.email && <a className={styles.mail} href={`mailto:${f.email}`}>{f.email}</a>}
        <div className={styles.cols}>
          {f.columns.map((c, i) => (
            <div key={i}>
              {c.title && <h3>{c.title}</h3>}
              <ul>{c.links.map((n) => <li key={n.href + n.label}>{n.href.startsWith("/") ? <ShutterLink href={n.href}>{n.label}</ShutterLink> : <a href={n.href}>{n.label}</a>}</li>)}</ul>
            </div>
          ))}
          {(!f.noLogo || f.line) && <div className={styles.sign}>{!f.noLogo && (f.logo ? <img src={f.logo.src} alt={f.logo.alt} /> : <Wordmark />)}{f.line && <p>{f.line}</p>}</div>}
        </div>
        {f.note && <p className={styles.note}>{f.note}</p>}
      </div>
    </footer>
  );
}
