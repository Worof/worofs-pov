import type { ReactNode } from "react";
import { Actor, type Role } from "@/features/effects/Actor";
import styles from "./PageTitle.module.css";

export function PageTitle({ title, children, lang, role }: { title: ReactNode; children?: ReactNode; lang?: "ar"; role?: Role }) {
  return (
    <header className={`wrap ${styles.title}`}>
      <div className={styles.words}>
        <h1 lang={lang} dir={lang === "ar" ? "rtl" : undefined}>{title}</h1>
        {children && <div className={styles.text}>{children}</div>}
      </div>
      {role && <Actor role={role} />}
    </header>
  );
}
