"use client";
import Image from "next/image";
import { useState } from "react";
import { PixelIcon, type Sprite } from "@/components/ui/PixelIcon";
import type { Certificate } from "@/domain/profile";
import { isArabic } from "@/lib/text";
import styles from "./certificates.module.css";

const TOPICS: Record<Certificate["topic"], { label: string; icon: Sprite }> = {
  ai: { label: "AI", icon: "brain" }, data: { label: "Data", icon: "graph" }, marketing: { label: "Marketing", icon: "megaphone" }, creative: { label: "Creative", icon: "palette" }, engineering: { label: "Engineering", icon: "chip" },
};
/** How many show before "Show all" is pressed. */
const FIRST = 12;

/** Certificates as badges on a game's achievements screen. */
export function Certificates({ all }: { all: readonly Certificate[] }) {
  const [show, setShow] = useState<Certificate["topic"] | "all">("all");
  const [open, setOpen] = useState(false);
  if (!all.length) return null;
  const topics = (Object.keys(TOPICS) as Certificate["topic"][]).filter((t) => all.some((c) => c.topic === t));
  const chosen = all.filter((c) => show === "all" || c.topic === show), hidden = open ? 0 : Math.max(0, chosen.length - FIRST);
  return (
    <section className={`wrap ${styles.box}`} id="certifications" aria-labelledby="certifications-title">
      <header><h2 id="certifications-title" data-fx="wipe">Certifications</h2><p>{all.length} badges unlocked so far.</p></header>
      {topics.length > 1 && (
        <div className={styles.filters} role="group" aria-label="Show certifications in">
          {(["all", ...topics] as const).map((t) => <button key={t} type="button" aria-pressed={show === t} onClick={() => setShow(t)}>{t === "all" ? "All" : TOPICS[t].label}</button>)}
        </div>
      )}
      <ul>
        {chosen.slice(0, chosen.length - hidden).map((c) => (
          <li key={c.slug} data-topic={c.topic}>
            <span className={styles.badge}>{c.brand?.logo ? <Image src={c.brand.logo.src} alt="" width={c.brand.logo.width} height={c.brand.logo.height} sizes="80px" /> : <PixelIcon name={TOPICS[c.topic].icon} />}</span>
            <div>
              <h3 lang={isArabic(c.title) ? "ar" : undefined}>{c.title}</h3>
              <p>{[c.issuer, c.when].filter(Boolean).join(", ")}</p>
              {(c.href || c.image) && <p className={styles.proof}>{c.href && <a href={c.href} target="_blank" rel="noreferrer" aria-label={`Verify: ${c.title}`}>Verify it</a>}{c.image && <a href={c.image.src} target="_blank" rel="noreferrer" aria-label={`See the certificate: ${c.title}`}>See the certificate</a>}</p>}
            </div>
          </li>
        ))}
      </ul>
      {hidden > 0 && <button type="button" className={`btn quiet ${styles.more}`} onClick={() => setOpen(true)}>Show all {chosen.length}</button>}
    </section>
  );
}
