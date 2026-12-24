"use client";
import Image from "next/image";
import { motion } from "motion/react";
import { useState } from "react";
import type { Photo } from "@/domain/profile";
import styles from "./ContactSheet.module.css";

/** A photographer's contact sheet: the viewfinder follows the frame you look at. */
export function ContactSheet({ photos }: { photos: readonly Photo[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className={styles.sheet}>
      <ul>
        {photos.map((p, i) => (
          <li key={p.image.src}>
            <button onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)} data-sound="shutter" aria-pressed={at === i} aria-label={p.title}>
              <Image src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} unoptimized />
              {at === i && <motion.span layoutId="finder" className={styles.finder} transition={{ type: "spring", stiffness: 300, damping: 30 }}><i /><i /><i /><i /></motion.span>}
            </button>
          </li>
        ))}
      </ul>
      <p aria-live="polite">{photos[at]?.title}</p>
    </div>
  );
}
