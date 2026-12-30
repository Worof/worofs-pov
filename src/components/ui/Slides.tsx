"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import type { Shot } from "@/domain/media";
import type { Words } from "@/i18n/words";
import styles from "./Slides.module.css";

/** A carousel to swipe or step through, one page at a time beside a peek of the next. */
export function Slides({ slides, name, t }: { slides: readonly Shot[]; name: string; t: Pick<Words, "slides" | "previous" | "following"> }) {
  const strip = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  if (!slides.length) return null;
  const last = slides.length - 1;
  const go = (n: number) => {
    const el = strip.current;
    const slide = el?.children[n] as HTMLElement | undefined;
    if (el && slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  /** The page nearest the start; at the very end, the last one. */
  const follow = () => {
    const el = strip.current!;
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) return setAt(last);
    const from = [...el.children].map((c) => Math.abs((c as HTMLElement).offsetLeft - el.offsetLeft - el.scrollLeft));
    setAt(from.indexOf(Math.min(...from)));
  };
  return (
    <section className={styles.slides} aria-label={`${t.slides}: ${name}`}>
      <div className={styles.bar}>
        <h2>{t.slides}</h2>
        {last > 0 && (
          <div className={styles.steps}>
            <button type="button" className="btn quiet" disabled={at === 0} onClick={() => go(at - 1)}>{t.previous}</button>
            <span dir="ltr">{at + 1} / {slides.length}</span>
            <button type="button" className="btn quiet" disabled={at === last} onClick={() => go(at + 1)}>{t.following}</button>
          </div>
        )}
      </div>
      {/* The pages keep their own language, so they always run from left to right. */}
      <ol ref={strip} dir="ltr" onScroll={follow} tabIndex={0} aria-label={name}>
        {slides.map((s) => <li key={s.src}><Image src={s.src} alt={s.alt} width={s.width} height={s.height} sizes="(max-width: 700px) 84vw, 420px" /></li>)}
      </ol>
    </section>
  );
}
