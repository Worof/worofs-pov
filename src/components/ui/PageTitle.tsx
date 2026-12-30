import type { ReactNode } from "react";
import { Actor, type Role } from "@/features/effects/Actor";
import type { Sprite } from "./PixelIcon";
import styles from "./PageTitle.module.css";

export function PageTitle({ title, children, lang, role, icon }: { title: ReactNode; children?: ReactNode; lang?: "ar"; role?: Role; icon?: Sprite | "none" }) {
  return (
    <header className={`wrap ${styles.title}`}>
      <div className={styles.words}>
        <h1 lang={lang} dir={lang === "ar" ? "rtl" : undefined}>{title}</h1>
        {children && <div className={styles.text}>{children}</div>}
      </div>
      {(role || icon) && icon !== "none" && <Actor role={role} icon={icon} />}
    </header>
  );
}
