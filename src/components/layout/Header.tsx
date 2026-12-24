"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Lettering } from "@/components/ui/Lettering";
import type { NavItem } from "@/domain/page";
import { useLight } from "@/features/light/light";
import { ShutterLink } from "@/features/transition/ShutterLink";
import styles from "./Header.module.css";

export function Header({ github, menu }: { github: string; menu: readonly NavItem[] }) {
  const path = usePathname();
  const { light, toggle } = useLight();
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
      <ShutterLink href="/" className={styles.mark} aria-label="Worof’s POV, home"><Lettering piece="logo" /></ShutterLink>
      <button className={styles.burger} aria-expanded={open} aria-controls="nav" onClick={() => setOpenAt(open ? null : path)}>{open ? "Close" : "Menu"}</button>
      <nav id="nav" className={styles.nav} aria-label="Main">
        {menu.map((n) => (
          <ShutterLink key={n.href} href={n.href} aria-current={(n.href === "/" ? path === "/" : path === n.href || path.startsWith(`${n.href}/`)) ? "page" : undefined}>{n.label}</ShutterLink>
        ))}
        {github && <a className={styles.icon} href={github} aria-label="GitHub"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.1v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .7Z" /></svg></a>}
        <button className={styles.icon} onClick={toggle} aria-label={light === "night" ? "Switch to day" : "Switch to night"}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            {light === "night" ? <path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" /> : <><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" /></>}
          </svg>
        </button>
      </nav>
    </header>
  );
}
