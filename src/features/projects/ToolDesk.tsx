"use client";
import { motion } from "motion/react";
import { useRef, useState, useSyncExternalStore } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { ToolNote } from "@/domain/profile";
import { play } from "@/features/sound/sound";
import styles from "./ToolDesk.module.css";
import { toolSprite } from "./tool-sprite";

const MOUSE = "(hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => { const m = matchMedia(MOUSE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

/** Papers on a desk. With a mouse they go anywhere; on a phone they slide sideways and spring back, so they never fight with scrolling. */
export function ToolDesk({ notes }: { notes: readonly ToolNote[] }) {
  const desk = useRef<HTMLUListElement>(null);
  const [order, setOrder] = useState<readonly string[]>([]);
  const mouse = useSyncExternalStore(subscribe, () => matchMedia(MOUSE).matches, () => false);
  return (
    <ul className={styles.desk} ref={desk}>
      {notes.map((n) => (
        <motion.li
          key={n.slug} id={n.slug} data-paper={n.paper} data-fx="hop" drag={mouse || "x"} dragConstraints={mouse ? desk : { left: 0, right: 0 }} dragElastic={mouse ? 0.12 : 0.4} dragMomentum={false} whileDrag={{ scale: 1.05, cursor: "grabbing" }}
          style={{ zIndex: order.indexOf(n.slug) + 1 }} onDragStart={() => { setOrder((o) => [...o.filter((x) => x !== n.slug), n.slug]); play("lift"); }} onDragEnd={() => play("drop")}
        >
          <h2>{n.title}</h2>
          <ul>{n.tools.map((t, i) => <li key={t} style={{ "--i": i } as React.CSSProperties} onPointerEnter={(e) => e.pointerType === "mouse" && play("move")}><PixelIcon name={toolSprite(t)} /><span>{t}</span></li>)}</ul>
        </motion.li>
      ))}
    </ul>
  );
}
