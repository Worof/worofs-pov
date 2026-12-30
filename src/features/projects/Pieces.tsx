"use client";
import Image from "next/image";
import type { Clip, Shot } from "@/domain/media";
import { useWords } from "@/i18n/context";
import { langOf as lang } from "@/lib/text";
import styles from "./Pieces.module.css";

function Words({ of }: { of: { title?: string; text?: string; href?: string; label?: string } }) {
  const t = useWords();
  return (
    <figcaption>
      {of.title && <h4 lang={lang(of.title)} dir="auto">{of.title}</h4>}
      {of.text && <p lang={lang(of.text)} dir="auto">{of.text}</p>}
      {of.href && <a className="btn" href={of.href} lang={lang(of.label)}>{of.label || t.seeLive}<span className="sr">{of.title ? `: ${of.title}` : ""}</span></a>}
    </figcaption>
  );
}

/** Each piece of work: its picture, what it is, and its button underneath. */
export function Pieces({ shots }: { shots: readonly Shot[] }) {
  if (!shots.length) return null;
  const tall = shots.every((s) => s.width / s.height < 0.7);
  return (
    <div className={styles.pieces} data-fx="hop" data-swipe data-tall={tall || undefined} data-one={shots.length === 1 || undefined}>
      {shots.map((s) => (
        <figure key={s.src}>
          <div className={styles.frame} data-whole={s.width / s.height < 1.2 || undefined}><Image src={s.src} alt={s.alt} width={s.width} height={s.height} sizes="(max-width: 700px) 92vw, 480px" /></div>
          <Words of={s} />
        </figure>
      ))}
    </div>
  );
}

export function Reels({ videos, name }: { videos: readonly Clip[]; name: string }) {
  if (!videos.length) return null;
  return (
    <div className={styles.reels} data-fx="hop" data-swipe>
      {videos.map((v) => (
        <figure key={v.src}>
          <video controls playsInline preload="none" poster={v.poster || undefined} width={v.width} height={v.height} aria-label={v.title || name}><source src={v.src} /></video>
          <Words of={v} />
        </figure>
      ))}
    </div>
  );
}
