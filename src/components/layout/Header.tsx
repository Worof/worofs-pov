"use client";
import { useEffect, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { HeaderBar } from "@/domain/frame";
import { play, setSound, useSound } from "@/features/sound/sound";
import { useLight } from "@/features/light/light";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { useLang, usePlainPath, useWords } from "@/i18n/context";
import { localize, plain } from "@/i18n/lang";
import styles from "./Header.module.css";

const isHere = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/* eslint-disable @next/next/no-img-element -- a small logo that may be an SVG or was uploaded a second ago */
export function Header({ bar: { first, second, logo, menu, github, noLight, noSound, noLanguage } }: { bar: HeaderBar }) {
  const path = usePlainPath();
  const lang = useLang();
  const t = useWords();
  const other = lang === "ar" ? "en" : "ar";
  const { light, toggle } = useLight();
  const sound = useSound();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path; // moving to another page closes the menu by itself

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  return (
    <header className={styles.header} data-open={open || undefined} data-home={path === "/" || undefined} data-scrolled={scrolled || undefined}>
      <ShutterLink href="/" className={styles.mark} aria-label={t.home}>{logo ? <img src={logo.src} alt="" /> : <>{first && <span>{first}</span>}{second && <span>{second}</span>}</>}</ShutterLink>
      {!noSound && <button className={`${styles.icon} ${styles.sound}`} data-sound="none" aria-pressed={sound} aria-label={t.sound} title={sound ? t.soundOn : t.soundOff} onClick={() => { setSound(!sound); play("start"); }}><PixelIcon name={sound ? "sound" : "mute"} /></button>}
      <button className={styles.burger} data-sound={open ? "back" : "open"} aria-expanded={open} aria-controls="nav" onClick={() => setOpenAt(open ? null : path)}>{open ? t.close : t.menu}</button>
      {/* A plain link: the whole document changes direction, so it has to load again. It keeps your place on the page. */}
      {!noLanguage && <a className={styles.lang} href={localize(other, path)} lang={other} hrefLang={other} title={t.otherLanguageHint} onClick={(e) => { e.currentTarget.href = localize(other, path) + location.search + location.hash; }} aria-label={t.otherLanguage}>{/* A small screen has no room for the whole word. */}<span>{t.otherLanguage}</span>{t.otherLanguageShort !== t.otherLanguage && <span>{t.otherLanguageShort}</span>}</a>}
      <nav id="nav" className={styles.nav} aria-label={t.main}>
        {menu.map((n) => n.href.startsWith("/") ? (
          <ShutterLink key={n.href + n.label} href={n.href} data-home={plain(n.href) === "/" || undefined} aria-current={isHere(plain(n.href), path) ? "page" : undefined}>{n.label}</ShutterLink>
        ) : <a key={n.href + n.label} href={n.href} target="_blank" rel="noopener">{n.label}</a>)}
        {github && <a className={styles.icon} href={github} aria-label="GitHub"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.1v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .7Z" /></svg></a>}
        {!noLight && <button className={styles.icon} data-sound={light === "night" ? "day" : "night"} onClick={toggle} aria-label={light === "night" ? t.toDay : t.toNight}>
          <PixelIcon name={light === "night" ? "moon" : "sun"} />
        </button>}
      </nav>
    </header>
  );
}
