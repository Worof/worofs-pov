"use client";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Lettering } from "@/components/ui/Lettering";
import { useShutter } from "@/features/transition/shutter";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Hotspot, HotspotId } from "@/domain/hotspot";
import { isArabic } from "@/lib/text";
import { AREAS, TOUR } from "./hotspots";
import { Painting } from "./Painting";
import { placeOn } from "./painting";
import { frameFor, nextOnTour, panelFor, type Box } from "./viewfinder";
import styles from "./NileScene.module.css";

const spring = { type: "spring", stiffness: 260, damping: 28 } as const;

export function NileScene({ intro, hotspots }: { intro: string; hotspots: readonly Hotspot[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<HotspotId, HTMLElement>());
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<HotspotId | null>(null);
  const [touring, setTouring] = useState(true);
  const [frame, setFrame] = useState<Box | null>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const reduced = useReducedMotion();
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
    const id = setInterval(() => setActive((now) => nextOnTour(TOUR, now)), 2600);
    return () => clearInterval(id);
  }, [touring, reduced]);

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
      style={placeOn(AREAS[h.slug])}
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
      aria-label="Worof by the Nile, with her things around her"
      onKeyDown={(e) => e.key === "Escape" && setActive(null)}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" && !(e.target as Element).closest("a, [role=button]")) { setTouring(false); setActive(null); }
      }}
    >
      <div className={styles.world}>
        <Painting alt="Worof in a sage hijab and black coat, sitting by the Nile with a coffee, her laptop, camera and sketchbook beside her" />
        {hotspots.filter((h) => AREAS[h.slug]).map(spot)}
      </div>
      <svg className={styles.birds} viewBox="0 0 160 60" aria-hidden="true">
        <path d="M128 10q8-6 15 0q7-6 15 0" /><path d="M64 48q6-5 11 0q6-5 11 0" /><path d="M2 40q4-3 7 0q4-3 7 0" />
      </svg>

      <div className={styles.title}>
        <h1><Lettering piece="title" /></h1>
        <Lettering piece="tag" className={styles.tag} />
        <p className="sr">{intro}</p>
      </div>
      <a className={styles.down} href="#more" aria-label="Scroll to explore"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M6 13l6 6 6-6" /></svg></a>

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
          className={styles.peek}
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
                  <b lang={isArabic(item.title) ? "ar" : undefined} dir={isArabic(item.title) ? "rtl" : undefined}>{item.title}</b>
                  {item.note && <span>{item.note}</span>}
                </ShutterLink>
              </li>
            ))}
          </ul>
          <ShutterLink className={styles.all} href={open.href}>Open this page</ShutterLink>
        </div>
      )}
    </section>
  );
}
