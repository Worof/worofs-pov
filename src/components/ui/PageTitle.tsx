import type { ReactNode } from "react";
import styles from "./PageTitle.module.css";

export function PageTitle({ title, children, lang }: { title: ReactNode; children?: ReactNode; lang?: "ar" }) {
  return (
    <header className={`wrap ${styles.title}`}>
      <h1 lang={lang} dir={lang === "ar" ? "rtl" : undefined}>{title}</h1>
      {children && <div>{children}</div>}
    </header>
  );
}
