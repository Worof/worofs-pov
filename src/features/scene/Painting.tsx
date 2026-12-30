"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Shot } from "@/domain/media";
import { createMotion, type Motion } from "./motion";
import { PAINTING, placeOn } from "./painting";
import styles from "./Painting.module.css";

const LID = { x: 468, y: 232, w: 38, h: 36 };
const STEAM = { x: 566, y: 272, w: 40, h: 72 };

/** The painting, alive: river, sails, leaves, scarf, breath, blink, steam. Still with reduced motion. */
export function Painting({ alt, instead }: { alt: string; instead?: Shot }) {
  const img = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [alive, setAlive] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const art = img.current;
    const el = canvas.current;
    if (!art || !el || reduced) return;
    const mask = new Image();
    mask.src = "/scene/motion.png";
    let motion: Motion | null = null;
    let frame = 0;
    let onScreen = true;
    let gone = false;
    const tick = (now: number) => {
      motion?.draw(now / 1000);
      frame = onScreen ? requestAnimationFrame(tick) : 0;
    };
    const watch = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting;
      if (onScreen && !frame && motion) frame = requestAnimationFrame(tick);
    });
    Promise.all([art.decode(), mask.decode()]).then(() => {
      if (gone) return;
      el.width = Math.min(art.naturalWidth, Math.round(el.clientWidth * Math.min(devicePixelRatio, 2)));
      el.height = Math.round((el.width * PAINTING.height) / PAINTING.width);
      motion = createMotion(el, art, mask);
      if (!motion) return;
      watch.observe(el);
      frame = requestAnimationFrame(tick);
      setAlive(true);
    }).catch(() => {});
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      motion?.dispose();
      setAlive(false);
    };
  }, [reduced, instead]);

  // eslint-disable-next-line @next/next/no-img-element -- her own picture, at its own size
  if (instead) return <div className={styles.painting}><img src={instead.src} alt={alt} style={{ objectFit: "cover" }} fetchPriority="high" /></div>;
  return (
    <div className={styles.painting}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the same file feeds the WebGL texture */}
      <img ref={img} src="/scene/nile.webp" srcSet="/scene/nile-small.webp 1672w, /scene/nile.webp 2508w" sizes="(max-aspect-ratio: 4/5) 125vh, max(100vw, 178vh)" alt={alt} fetchPriority="high" />
      <canvas ref={canvas} aria-hidden="true" style={{ opacity: alive ? 1 : 0 }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- a 2 kB eyelid */}
      <img className={styles.lid} src="/scene/lid.webp" alt="" style={placeOn(LID)} />
      <svg className={styles.steam} style={placeOn(STEAM)} viewBox="0 0 50 90" aria-hidden="true">
        <path d="M16 88c-9-14 9-22 0-38s8-20 2-34" /><path d="M32 88c-9-14 9-22 0-38s8-20 2-34" />
      </svg>
    </div>
  );
}
