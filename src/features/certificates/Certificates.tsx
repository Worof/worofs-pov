"use client";
import Image from "next/image";
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { PixelIcon, type Sprite } from "@/components/ui/PixelIcon";
import type { Certificate } from "@/domain/profile";
import { play } from "@/features/sound/sound";
import { isArabic } from "@/lib/text";
import { useWords } from "@/i18n/context";
import { bend, route } from "./route";
import styles from "./certificates.module.css";

const ICONS: Record<Certificate["topic"], Sprite> = { ai: "brain", data: "graph", marketing: "megaphone", creative: "palette", engineering: "chip" };
const STEP = 420;

/** Stops per row on phones, tablets and desktops. The style sheet picks one, so the map is right before any script runs. */
const place = (i: number) => {
  const [s, m, l] = [bend(i, 4), bend(i, 6), bend(i, 8)];
  return { "--as": s.area, "--ts": s.turn, "--am": m.area, "--tm": m.turn, "--al": l.area, "--tl": l.turn } as CSSProperties;
};

/** Certificates as the levels of a game: a boat goes down the Nile in the order they were earned, and the last stop is still being built. */
export function Certificates({ all }: { all: readonly Certificate[] }) {
  const t = useWords();
  const { levels, side } = route(all);
  const end = levels.length, stops = end + 1 + side.length;
  const [at, setAt] = useState(Math.max(0, end - 1));
  const [topic, setTopic] = useState<Certificate["topic"] | "all">("all");
  const [sailing, setSailing] = useState(false);
  const [again, setAgain] = useState(false);
  const map = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!sailing) return;
    const timer = setTimeout(() => {
      if (at >= end) return setSailing(false);
      moved.current = true;
      setAt(at + 1);
      play(at + 1 === end ? "win" : "move");
    }, STEP);
    return () => clearTimeout(timer);
  }, [sailing, at, end]);

  /** Keeps the boat in sight. On small screens the card covers the bottom of the map. */
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const boat = map.current?.querySelector(`[data-stop="${at}"]`)?.getBoundingClientRect(), card = map.current?.nextElementSibling?.getBoundingClientRect();
    if (!boat || !card) return;
    const below = card.left < boat.right ? Math.min(innerHeight, card.top) : innerHeight;
    if (boat.top < 130 || boat.bottom > below - 20) scrollBy({ top: boat.top - Math.max(150, below * 0.4), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at]);

  if (!all.length) return null;
  const topics = (Object.keys(ICONS) as Certificate["topic"][]).filter((x) => all.some((c) => c.topic === x));
  const now = at < end ? levels[at]!.certificate : at > end ? side[at - end - 1]! : null;
  const label = now ? (at < end ? t.cleared(at + 1) : t.sideCleared) : t.loading(end + 1);

  const go = (to: number, follow = false, focus = false) => {
    const next = (to + stops) % stops;
    setSailing(false);
    moved.current = follow;
    setAt(next);
    if (follow && focus) map.current?.querySelector<HTMLElement>(`[data-stop="${next}"]`)?.focus({ preventScroll: true });
  };
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: end }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to, true, true);
    play("move");
  };
  const stop = (i: number, name: string, face: string, c?: Certificate) => (
    <button type="button" role="radio" aria-checked={at === i} aria-label={name} title={c?.title} tabIndex={at === i ? 0 : -1} data-stop={i} data-topic={c?.topic} data-dim={c && topic !== "all" && c.topic !== topic ? "" : undefined} onClick={() => go(i)}>
      {face}{c?.image && <i aria-hidden="true" />}
    </button>
  );
  const named = (c: Certificate, before: string) => `${before}: ${[c.title, c.issuer, c.when].filter(Boolean).join(", ")}`;

  return (
    <section className={`wrap ${styles.box}`} id="certifications" aria-labelledby="certifications-title">
      <header>
        <h2 id="certifications-title" data-fx="wipe">{t.certifications}</h2>
        <p>{t.certificatesText(end, side.length)}</p>
      </header>
      <div className={styles.tools}>
        {topics.length > 1 && (
          <div className={styles.filters} role="group" aria-label={t.lightUp}>
            {(["all", ...topics] as const).map((x) => <button key={x} type="button" data-topic={x} aria-pressed={topic === x} onClick={() => setTopic(x)}>{x === "all" ? t.all : t.topics[x]}</button>)}
          </div>
        )}
        {end > 1 && <button type="button" className={`btn ${styles.sail}`} onClick={() => { if (sailing) return setSailing(false); setTopic("all"); moved.current = true; setAt(0); setSailing(true); }}>{sailing ? t.dropAnchor : t.sail}</button>}
      </div>
      <div className={styles.game}>
        <div className={styles.map} role="radiogroup" aria-label={t.certificateMap} ref={map} onKeyDown={keys}>
          <div className={styles.river}>
            {levels.map(({ certificate: c, year }, i) => (
              <div key={c.slug} className={styles.stop} style={place(i)}>
                {year && <b aria-hidden="true">{year}</b>}
                {stop(i, named(c, t.level(i + 1)), String(i + 1), c)}
                {at === i && <PixelIcon name="boat" className={styles.boat} />}
              </div>
            ))}
            <div className={`${styles.stop} ${styles.last}`} style={place(end)}>
              {stop(end, t.stillLoading(end + 1), "?")}
              {at === end && <PixelIcon name="boat" className={styles.boat} />}
            </div>
          </div>
          {side.length > 0 && (
            <div className={styles.side}>
              <p>{t.sideText}</p>
              <div>{side.map((c, i) => <div key={c.slug} className={styles.stop}>{stop(end + 1 + i, named(c, t.sideQuest), "!", c)}{at === end + 1 + i && <PixelIcon name="boat" className={styles.boat} />}</div>)}</div>
            </div>
          )}
        </div>
        <div className={styles.card} data-topic={now?.topic}>
          <div className={styles.screen} key={at}>
            {now?.image ? <Image src={now.image.src} alt={now.image.alt} width={now.image.width} height={now.image.height} sizes="(max-width: 900px) 110px, 400px" /> : <PixelIcon name={now ? ICONS[now.topic] : "next"} />}
          </div>
          <div className={styles.words}>
            <p className={styles.level}>{label}</p>
            {now ? (
              <>
                <h3 lang={isArabic(now.title) ? "ar" : undefined}>{now.title}</h3>
                <p className={styles.from}>{[now.issuer, now.when].filter(Boolean).join(", ")}</p>
                {now.line && <p className={styles.line}>{now.line}</p>}
                {(now.href || now.image) && <p className={styles.proof}>{now.href && <a href={now.href} target="_blank" rel="noreferrer" aria-label={t.verifyNamed(now.title)}>{t.verify}</a>}{now.image && <a href={now.image.src} target="_blank" rel="noreferrer" aria-label={t.certificateNamed(now.title)}>{t.fullSize}</a>}</p>}
              </>
            ) : (
              <>
                <h3>{t.stillTrying}</h3>
                <p className={styles.line} aria-live="polite">{again ? t.again : t.unfinished}</p>
                {!again && <p className={styles.proof}><button type="button" data-sound="none" onClick={() => { setAgain(true); play("win"); }}>{t.yes}</button><button type="button" disabled>{t.no}</button></p>}
              </>
            )}
          </div>
          <div className={styles.steps}><button type="button" onClick={() => go(at - 1, true)}>{t.back}</button><button type="button" onClick={() => go(at + 1, true)}>{t.next}</button></div>
        </div>
      </div>
    </section>
  );
}
