"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Exhibit } from "@/domain/exhibit";
import { useLight } from "@/features/light/light";
import { play } from "@/features/sound/sound";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { useLang, useWords } from "@/i18n/context";
import { langOf } from "@/lib/text";
import styles from "./Gallery.module.css";
import type { Hall, Thing } from "./hall";
import { indexAt, scrollFor } from "./walk";

export interface OnWall extends Exhibit {
  /** A copy small enough to hang in the scene. */
  print: string;
}

/** Five small things to try on the way, in the order of their icons. */
const GAME = ["cat", "boat", "lamp", "look", "end"] as const;
type Task = (typeof GAME)[number];
const ICONS = { cat: "cat", boat: "boat", lamp: "lamp", look: "eye", end: "flag" } as const;
const LOOKS = 3;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const words = (text: string) => ({ lang: langOf(text), dir: "auto" as const });

/** Her pictures along the Corniche. The page scrolls as any page does, and scrolling is walking. The same pictures are always there as a list. */
export function Gallery({ title, intro, pictures }: { title: string; intro: string; pictures: readonly OnWall[] }) {
  const t = useWords();
  const mirrored = useLang() === "ar";
  const { light } = useLight();
  const road = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hall = useRef<Hall | null>(null);
  const boat = useRef<HTMLInputElement>(null);
  const night = useRef(light === "night");
  const [view, setView] = useState<"walk" | "list">("walk");
  const [flat, setFlat] = useState(false);
  const [ready, setReady] = useState(false);
  const [at, setAt] = useState(0);
  const [begun, setBegun] = useState(false);
  const [close, setClose] = useState(false);
  const [found, setFound] = useState<readonly Task[]>([]);
  const done = useRef(new Set<Task>());
  const seen = useRef(new Set<number>());
  const count = pictures.length;
  const walk = view === "walk" && !flat;

  const length = () => (road.current ? road.current.offsetHeight - stage.current!.offsetHeight : 0);
  const top = () => (road.current ? road.current.getBoundingClientRect().top + scrollY : 0);
  const step = useCallback((index: number, gently = true) => scrollTo({ top: top() + scrollFor(index, length(), count), behavior: gently && !still() ? "smooth" : "instant" }), [count]);
  /** Which picture you stopped at, and where on the walk you were. */
  const stop = useRef<{ picture: number; from: number } | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const place = useCallback(() => indexAt(scrollY - top(), length(), count), [count]);
  const find = useCallback((task: Task) => {
    if (done.current.has(task)) return;
    done.current.add(task);
    setFound([...done.current]);
    if (done.current.size < GAME.length) return play("found");
    play("win");
    hall.current?.celebrate();
  }, []);
  const lookAt = useCallback((picture: number | null) => {
    if (picture === null && !stop.current) return;
    stop.current = picture === null ? null : { picture, from: place() };
    hall.current?.look(picture);
    setClose(picture !== null);
    setAt(picture ?? Math.round(place()));
    play(picture === null ? "drop" : "lift");
    if (picture !== null && seen.current.add(picture).size >= LOOKS) find("look");
  }, [place, find]);

  // The scene is large, so it is fetched after the page. Where it can’t be drawn, the list takes its place.
  useEffect(() => {
    if (!walk) return;
    let gone = false, inSight = true, asleep = false;
    const el = canvas.current!, box = stage.current!;
    const wake = () => { const h = hall.current; if (h) { if (inSight && !asleep && !still()) h.start(); else h.stop(); } };
    const sizes = new ResizeObserver(() => hall.current?.resize(box.clientWidth, box.clientHeight));
    const sight = new IntersectionObserver(([e]) => { inSight = e!.isIntersecting; wake(); });
    const hidden = () => { asleep = document.hidden; wake(); };
    const scrolled = () => {
      const index = place();
      hall.current?.goTo(index);
      if (boat.current && document.activeElement !== boat.current) boat.current.value = String(index);
      setBegun(index > 0.2);
      if (index > count - 1.1) find("end");
      // Walking on means you have finished looking.
      if (stop.current && Math.abs(index - stop.current.from) > 0.45) lookAt(null);
      if (!stop.current) setAt(Math.round(index));
    };
    void import("./hall").then(({ Hall }) => {
      if (gone) return;
      try {
        hall.current = new Hall(el, {
          pictures: pictures.map((p) => ({ src: p.print, width: p.image.width, height: p.image.height })), night: night.current, side: mirrored ? -1 : 1, still: still(),
          onPicture: (i) => (stop.current?.picture === i ? link.current?.click() : lookAt(i)),
          onTouch: (thing: Thing) => { play(({ cat: "meow", boat: "start", lamp: "select" } as const)[thing]); find(thing); },
          onAway: () => lookAt(null),
        });
      } catch (e) { console.warn("The gallery is shown as a list:", e); setFlat(true); return; }
      hall.current.resize(box.clientWidth, box.clientHeight);
      scrolled(); wake(); setReady(true);
    });
    sizes.observe(box); sight.observe(box);
    addEventListener("scroll", scrolled, { passive: true });
    document.addEventListener("visibilitychange", hidden);
    return () => {
      gone = true; stop.current = null; setReady(false); setClose(false);
      sizes.disconnect(); sight.disconnect();
      removeEventListener("scroll", scrolled); document.removeEventListener("visibilitychange", hidden);
      hall.current?.dispose(); hall.current = null;
    };
  }, [walk, pictures, count, mirrored, place, lookAt, find]);

  useEffect(() => { night.current = light === "night"; hall.current?.light(night.current); }, [light]);

  // A click is a click, and a sideways drag is a walk. Up and down stays with the page.
  const grip = useRef<{ x: number; y: number; from: number; far: boolean } | null>(null);
  const spot = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const down = (e: React.PointerEvent) => { if (e.button === 0) { grip.current = { x: e.clientX, y: e.clientY, from: scrollY, far: false }; } };
  const move = (e: React.PointerEvent) => {
    const g = grip.current, el = canvas.current!;
    if (!g) { if (e.pointerType !== "mouse") return; const [x, y] = spot(e); hall.current?.gazeAt((x / el.clientWidth) * 2 - 1, (y / el.clientHeight) * 2 - 1); el.style.cursor = hall.current?.over(x, y) ? "pointer" : "grab"; return; }
    const dx = e.clientX - g.x;
    if (!g.far && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - g.y)) { g.far = true; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; }
    if (g.far) scrollTo({ top: g.from - ((mirrored ? -dx : dx) * 3.2 * length()) / (count * 420), behavior: "instant" });
  };
  const up = (e: React.PointerEvent) => {
    const g = grip.current; grip.current = null;
    if (canvas.current) canvas.current.style.cursor = "";
    if (g && !g.far && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) hall.current?.click(...spot(e));
  };
  // The left and right keys walk from anywhere on the page. Up, down and space scroll, which walks too.
  useEffect(() => {
    if (!walk) return;
    const keys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.("input, textarea, select, dialog, [contenteditable]")) return;
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) step(Math.round(place()) + (mirrored ? -d : d)); else if (e.key === "Escape") lookAt(null);
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [walk, mirrored, place, step, lookAt]);
  const attempt = (task: Task) => { if (task === "look") lookAt(close ? null : at); else if (task === "end") step(count - 1); else hall.current?.touch(task); };
  const hints: Record<Task, string> = { cat: t.petCat, boat: t.sendBoat, lamp: t.turnLamp, look: t.lookThree, end: t.reachEnd };
  const p = pictures[at] ?? pictures[0]!;

  return (
    <>
      {!flat && !close && (
        <div className={styles.views} role="group" aria-label={title}>
          <button type="button" aria-pressed={view === "walk"} onClick={() => { setView("walk"); scrollTo({ top: 0, behavior: "instant" }); }}>{t.galleryWalk}</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => { setView("list"); scrollTo({ top: 0, behavior: "instant" }); }}>{t.galleryList}</button>
        </div>
      )}
      {walk ? (
        <div ref={road} className={styles.road} style={{ "--stops": count - 1 } as React.CSSProperties}>
          <div ref={stage} className={styles.stage} data-ready={ready || undefined} data-close={close || undefined} data-begun={begun || close || undefined}>
            <canvas ref={canvas} aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { grip.current = null; }} onPointerLeave={() => hall.current?.gazeAt(0, 0)} />
            <div className={styles.opening}>
              <h1 {...words(title)}>{title}</h1>
              <div className={styles.note}><p {...words(intro)}>{intro}</p><p className={styles.hint}>{t.galleryHint}</p></div>
            </div>
            <div className={styles.game} role="group" aria-label={t.galleryGame}>
              {GAME.map((task) => <button key={task} type="button" data-sound="none" data-found={found.includes(task) || undefined} aria-label={`${hints[task]}${found.includes(task) ? ` (${t.taskDone})` : ""}`} onClick={() => attempt(task)}><PixelIcon name={ICONS[task]} /><span aria-hidden="true">{hints[task]}</span></button>)}
              <b role="status">{found.length === GAME.length ? t.allFound : `${found.length}/${GAME.length}`}</b>
            </div>
            <div className={styles.label} inert={!begun && !close}>
              <div aria-live="polite">
                <h2 key={p.slug} {...words(p.title)}>{p.title}</h2>
                {p.note && <p {...words(p.note)}>{p.note}</p>}
              </div>
              <div className={styles.acts}>
                <button type="button" className="btn quiet" data-sound="none" onClick={() => lookAt(close ? null : at)}>{close ? t.stepBack : t.lookCloser}</button>
                {p.href && <ShutterLink ref={link} href={p.href} className="btn">{t.seeStory}</ShutterLink>}
              </div>
            </div>
            <div className={styles.river}>
              <button type="button" aria-label={t.galleryBefore} disabled={at === 0} onClick={() => step(at - 1)}><Arrow back={!mirrored} /></button>
              <input ref={boat} type="range" min={0} max={count - 1} step="any" defaultValue={0} aria-label={t.galleryPlace} aria-valuetext={p.title}
                onKeyDown={(e) => { const ahead = mirrored ? -1 : 1, d = { ArrowRight: ahead, ArrowUp: 1, ArrowLeft: -ahead, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); step(at + d); } }}
                onChange={(e) => step(Number(e.target.value), false)} onPointerUp={(e) => e.currentTarget.blur()} />
              <button type="button" aria-label={t.galleryNext} disabled={at === count - 1} onClick={() => step(at + 1)}><Arrow back={mirrored} /></button>
            </div>
          </div>
        </div>
      ) : (
        <section className={`wrap ${styles.list}`}>
          <h1 {...words(title)}>{title}</h1>
          <p {...words(intro)}>{intro}</p>
          <ul>{pictures.map((x) => (
            <li key={x.slug}>
              <Image src={x.image.src} alt={x.image.alt || x.title} width={x.image.width} height={x.image.height} sizes="(max-width: 640px) 90vw, (max-width: 1100px) 44vw, 400px" />
              <h2 {...words(x.title)}>{x.href ? <ShutterLink href={x.href}>{x.title}</ShutterLink> : x.title}</h2>
              {x.note && <p {...words(x.note)}>{x.note}</p>}
            </li>
          ))}</ul>
        </section>
      )}
    </>
  );
}

const Arrow = ({ back }: { back?: boolean }) => <svg viewBox="0 0 5 9" aria-hidden="true" shapeRendering="crispEdges" style={back ? { transform: "scaleX(-1)" } : undefined}><path d="M0 0h1v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-1z" /></svg>;
