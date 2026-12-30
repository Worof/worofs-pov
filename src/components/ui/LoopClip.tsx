"use client";
import { useEffect, useRef, useState } from "react";
import type { Clip } from "@/domain/media";
import { useWords } from "@/i18n/context";
import styles from "./LoopClip.module.css";

/** A short silent clip that moves by itself while it’s on the screen. It can be stopped, and stays still for people who prefer that. */
export function LoopClip({ clip }: { clip: Clip }) {
  const t = useWords();
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const el = video.current!;
    stopped.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(([seen]) => { if (seen?.isIntersecting && !stopped.current) void el.play().catch(() => {}); else el.pause(); }, { threshold: 0.35 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const toggle = () => {
    const el = video.current!;
    stopped.current = !el.paused;
    if (el.paused) void el.play().catch(() => {}); else el.pause();
  };
  return (
    <div className={styles.clip}>
      <video ref={video} src={clip.src} poster={clip.poster || undefined} width={clip.width} height={clip.height} muted loop playsInline preload="none" aria-label={clip.title || undefined} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="btn quiet" onClick={toggle}>{playing ? t.pauseClip : t.playClip}</button>
    </div>
  );
}
