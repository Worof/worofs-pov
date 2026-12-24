"use client";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import type { ToolNote } from "@/domain/profile";
import styles from "./ToolDesk.module.css";

const TILT = [-2.4, 1.8, -1.2, 2.6, -2, 1.4];

/** Papers on a desk. Drag them around; the one you pick up comes to the top. */
export function ToolDesk({ notes }: { notes: readonly ToolNote[] }) {
  const desk = useRef<HTMLUListElement>(null);
  const [order, setOrder] = useState<readonly string[]>([]);
  return (
    <ul className={styles.desk} ref={desk}>
      {notes.map((n, i) => (
        <motion.li
          key={n.slug} id={n.slug} data-paper={n.paper} drag dragConstraints={desk} dragElastic={0.12} dragMomentum={false}
          initial={{ rotate: TILT[i % TILT.length] }} whileHover={{ rotate: 0 }} whileDrag={{ scale: 1.05, rotate: 0, cursor: "grabbing" }}
          style={{ zIndex: order.indexOf(n.slug) + 1 }} onPointerDown={() => setOrder((o) => [...o.filter((x) => x !== n.slug), n.slug])}
        >
          <h2>{n.title}</h2>
          <ul>{n.tools.map((t) => <li key={t}>{t}</li>)}</ul>
        </motion.li>
      ))}
    </ul>
  );
}
