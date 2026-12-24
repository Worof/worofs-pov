import type { ReactNode } from "react";
import styles from "./Strip.module.css";

/** A moving strip. The content is printed twice so the loop has no seam; the copy is hidden from screen readers. */
export function Strip({ children, seconds = 40, reverse, look }: { children: ReactNode; seconds?: number; reverse?: boolean; look: "ribbon" | "film" | "logos" }) {
  return (
    <div className={`${styles.strip} ${styles[look]}`}>
      <div className={styles.track} style={{ animationDuration: `${seconds}s`, animationDirection: reverse ? "reverse" : undefined }}>
        <div className={styles.set}>{children}</div>
        <div className={styles.set} aria-hidden="true" inert>{children}</div>
      </div>
    </div>
  );
}
