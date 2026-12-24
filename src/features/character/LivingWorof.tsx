"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { BLEED, createWebglRenderer } from "./renderer";
import { ART, approach, poseAt } from "./rig";
import styles from "./LivingWorof.module.css";

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Worof’s own illustration, alive. Falls back to the still drawing without WebGL or with reduced motion. */
export function LivingWorof({ alt, className = "" }: { alt: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [alive, setAlive] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    let stop = false;
    let cleanup = () => {};

    Promise.all([load("/character/worof.webp"), load("/character/worof-blink.webp")])
      .then(([art, lids]) => {
        if (stop) return;
        const renderer = createWebglRenderer(el, art, lids);
        const target = { x: 0, y: 0 };
        const look = { x: 0, y: 0 };
        let visible = true;
        let frame = 0;
        let last = performance.now();

        const onMove = (e: PointerEvent) => {
          const box = el.getBoundingClientRect();
          target.x = (e.clientX - (box.left + box.width / 2)) / (innerWidth / 2);
          target.y = (e.clientY - (box.top + box.height * 0.09)) / (innerHeight / 2);
        };
        const tick = (now: number) => {
          const dt = Math.min(0.1, (now - last) / 1000);
          last = now;
          look.x = approach(look.x, target.x, dt);
          look.y = approach(look.y, target.y, dt);
          renderer.draw(poseAt(now / 1000, look));
          frame = visible ? requestAnimationFrame(tick) : 0;
        };
        const watch = new IntersectionObserver(([entry]) => {
          visible = !!entry?.isIntersecting;
          if (visible && !frame) frame = requestAnimationFrame(tick);
        });
        const size = new ResizeObserver(() => {
          const ratio = Math.min(devicePixelRatio, 2);
          el.width = Math.round(el.clientWidth * ratio);
          el.height = Math.round(el.clientHeight * ratio);
        });
        size.observe(el);
        watch.observe(el);
        addEventListener("pointermove", onMove, { passive: true });
        frame = requestAnimationFrame(tick);
        setAlive(true);
        cleanup = () => {
          cancelAnimationFrame(frame);
          watch.disconnect();
          size.disconnect();
          removeEventListener("pointermove", onMove);
          renderer.dispose();
          setAlive(false);
        };
      })
      .catch(() => setAlive(false));

    return () => {
      stop = true;
      cleanup();
    };
  }, [reduced]);

  const bleedX = (BLEED / ART.width) * 100;
  const bleedY = (BLEED / ART.height) * 100;
  return (
    <div className={`${styles.figure} ${className}`} role="img" aria-label={alt}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the same file feeds the WebGL texture */}
      <img src="/character/worof.webp" alt="" width={ART.width} height={ART.height} fetchPriority="high" style={{ opacity: alive ? 0 : 1 }} />
      <canvas
        ref={canvas}
        aria-hidden="true"
        style={{ left: `-${bleedX}%`, top: `-${bleedY}%`, width: `${100 + 2 * bleedX}%`, height: `${100 + 2 * bleedY}%`, opacity: alive ? 1 : 0 }}
      />
      <svg className={styles.steam} viewBox="0 0 60 90" aria-hidden="true">
        <path d="M18 88c-9-14 9-22 0-38s8-20 2-34" /><path d="M36 88c-9-14 9-22 0-38s8-20 2-34" />
      </svg>
    </div>
  );
}
