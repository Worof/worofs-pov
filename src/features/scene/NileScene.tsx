"use client";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { iconOf, PixelIcon } from "@/components/ui/PixelIcon";
import { play, setSound } from "@/features/sound/sound";
import { useShutter } from "@/features/transition/shutter";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { useLang, useWords } from "@/i18n/context";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Hero } from "@/domain/frame";
import type { Hotspot, HotspotId } from "@/domain/hotspot";
import { langOf } from "@/lib/text";
import { placeOf, tourOf } from "./hotspots";
import { Painting } from "./Painting";
import { placeOn } from "./painting";
import { frameFor, nextOnTour, panelFor, type Box } from "./viewfinder";
import styles from "./NileScene.module.css";

const spring = { type: "spring", stiffness: 260, damping: 28 } as const;

export function NileScene({ hero, hotspots }: { hero: Hero; hotspots: readonly Hotspot[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<HotspotId, HTMLElement>());
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<HotspotId | null>(null);
  const [touring, setTouring] = useState(true);
  const [found, setFound] = useState<readonly HotspotId[]>([]);
  const [frame, setFrame] = useState<Box | null>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const reduced = useReducedMotion();
  const t = useWords();
  const lang = useLang();
  const go = useShutter();
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined);

  const measure = useCallback((id: HotspotId | null) => {
    const el = id && spots.current.get(id);
    if (!el || !stage.current) return setFrame(null);
    setFrame(frameFor(el.getBoundingClientRect(), stage.current.getBoundingClientRect()));
  }, []);

  // Before anyone interacts, the viewfinder looks around on its own to show what can be opened.
  useEffect(() => {
    if (!touring || reduced) return;
    const tour = tourOf(hotspots.map((h) => h.slug));
    if (!tour.length) return;
    const id = setInterval(() => setActive((now) => nextOnTour(tour, now)), 2600);
    return () => clearInterval(id);
  }, [touring, reduced, hotspots]);

  useLayoutEffect(() => {
    measure(active);
    const onResize = () => measure(active);
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, [active, measure]);

  const open = !touring && active ? hotspots.find((h) => h.slug === active) : undefined;

  useLayoutEffect(() => {
    if (!open || !frame || !panel.current || !stage.current) return setPlace(null);
    const stageBox = stage.current.getBoundingClientRect();
    const her = spots.current.get("me")?.getBoundingClientRect();
    setPlace(panelFor({
      frame,
      stage: { width: stage.current.clientWidth, height: stage.current.clientHeight },
      panel: { width: panel.current.offsetWidth, height: panel.current.offsetHeight },
      avoid: her && open.slug !== "me" ? { left: her.left - stageBox.left, top: her.top - stageBox.top, width: her.width, height: her.height } : undefined,
    }));
  }, [open, frame]);

  const focusOn = (id: HotspotId) => {
    clearTimeout(leave.current);
    setTouring(false);
    setActive(id);
    if (found.includes(id)) return active === id ? undefined : play("open");
    setFound([...found, id]);
    play(found.length + 1 === hotspots.length ? "win" : "found");
  };
  const letGo = () => {
    clearTimeout(leave.current);
    leave.current = setTimeout(() => setActive(null), 380);
  };

  const spot = (h: Hotspot) => (
    <a
      key={h.slug}
      href={h.href}
      ref={(el) => {
        if (el) spots.current.set(h.slug, el);
        else spots.current.delete(h.slug);
      }}
      className={styles.spot}
      style={placeOn(placeOf(h.slug, hero.scene.areas))}
      data-active={active === h.slug || undefined}
      aria-label={h.label}
      onPointerEnter={(e) => e.pointerType === "mouse" && focusOn(h.slug)}
      onPointerLeave={(e) => e.pointerType === "mouse" && letGo()}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && focusOn(h.slug)}
      onClick={(e) => {
        if (!go || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        // On a touch screen the first tap looks, the second one opens.
        const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
        if (touch && (touring || active !== h.slug)) return focusOn(h.slug);
        const b = e.currentTarget.getBoundingClientRect();
        go(h.href, { x: b.left + b.width / 2, y: b.top + b.height / 2 });
      }}
    />
  );

  return (
    <section
      ref={stage}
      className={styles.stage}
      aria-label={t.scene}
      onKeyDown={(e) => e.key === "Escape" && setActive(null)}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" && !(e.target as Element).closest("a, i, [role=button]")) { setTouring(false); setActive(null); }
      }}
    >
      <div className={styles.world}>
        <Painting alt={hero.image?.alt || t.painting} instead={hero.image} />
        {hotspots.map(spot)}
      </div>
      {!hero.noBirds && <svg className={styles.birds} viewBox="0 0 160 60" aria-hidden="true">
        <path d="M126 14h6v-4h6v4h4v4h4v-4h4v-4h6v4h6" /><path d="M62 48h5v-4h5v4h3v3h3v-3h3v-4h5v4h5" /><path d="M2 40h4v-3h4v3h2v3h2v-3h2v-3h4v3h4" />
      </svg>}

      <div className={styles.title} style={hero.scene.title && { "--tx": `${hero.scene.title.x * 100}%`, "--ty": hero.scene.title.y } as React.CSSProperties}>
        <h1 lang={langOf(hero.title) ?? "en"} dir={langOf(hero.title) ? "rtl" : "ltr"}>{hero.title}</h1>
        <p className={styles.tag}>{hero.tagline}</p>
        {/* An inventory of what the visitor has looked at. The objects themselves are the links, so this stays silent. */}
        {!hero.noBag && hotspots.length > 0 && <div className={styles.bag} aria-hidden="true" data-full={found.length === hotspots.length || undefined}>
          {hotspots.map((h) => <i key={h.slug} data-found={found.includes(h.slug) || undefined} data-active={(!touring && active === h.slug) || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && focusOn(h.slug)} onPointerLeave={(e) => e.pointerType === "mouse" && letGo()} onClick={() => focusOn(h.slug)}><PixelIcon name={iconOf(h.icon || h.slug)} /></i>)}
          <b>{found.length === hotspots.length ? t.allFound : `${found.length}/${hotspots.length}`}</b>
        </div>}
        <p className="sr">{hero.intro}</p>
      </div>
      <div className={styles.go}>
        {hero.play && <ShutterLink className={`${styles.down} ${styles.play}`} href="/gallery" data-sound="none" onClick={() => { setSound(true); play("start"); }}>{hero.play}</ShutterLink>}
        {hero.start && (hero.startHref ? <ShutterLink className={styles.down} href={hero.startHref}>{hero.start}</ShutterLink> : <a className={styles.down} href="#more" data-sound="none" aria-label={hero.start === "Press start" || hero.start === "ابدأ اللعب" ? t.pressStartHint : undefined} onClick={() => { setSound(true); play("start"); }}>{hero.start}</a>)}
      </div>

      <AnimatePresence>
        {frame && active && (
          <motion.div
            className={styles.finder}
            aria-hidden="true"
            initial={{ ...frame, opacity: 0, scale: 1.25 }}
            animate={{ ...frame, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            transition={reduced ? { duration: 0 } : spring}
          >
            <i /><i /><i /><i />
            {touring && <span>{hotspots.find((h) => h.slug === active)?.label}</span>}
          </motion.div>
        )}
      </AnimatePresence>

      {open && (
        <div
          ref={panel}
          key={open.slug}
          className={styles.peek} data-peek
          style={place ? { "--x": `${place.left}px`, "--y": `${place.top}px` } as React.CSSProperties : { visibility: "hidden" }}
          onPointerEnter={(e) => e.pointerType === "mouse" && focusOn(open.slug)}
          onPointerLeave={(e) => e.pointerType === "mouse" && letGo()}
        >
          <h2>{open.title}</h2>
          <ul>
            {open.peek.map((item) => (
              <li key={item.title} data-image={item.image ? "" : undefined}>
                <ShutterLink href={item.href}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- 200px originals */}
                  {item.image && <img src={item.image.src} alt="" />}
                  <b lang={langOf(item.title)} dir={lang === "en" && langOf(item.title) ? "rtl" : undefined}>{item.title}</b>
                  {item.note && <span>{item.note}</span>}
                </ShutterLink>
              </li>
            ))}
          </ul>
          <ShutterLink className={styles.all} href={open.href}>{t.openPage}</ShutterLink>
        </div>
      )}
    </section>
  );
}
