"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProjectGroup } from "@/domain/project";
import { useWords } from "@/i18n/context";
import { parseFilter } from "./filter";
import { ProjectCard } from "./ProjectCard";
import styles from "./ProjectWall.module.css";

/** The filter lives in the address, so any view of the wall can be shared. */
export function ProjectWall({ groups }: { groups: readonly ProjectGroup[] }) {
  const t = useWords();
  const router = useRouter();
  const path = usePathname();
  const filter = parseFilter(useSearchParams().get("show"), groups.map((g) => g.category));
  const shown = filter === "all" ? groups : groups.filter((g) => g.category.slug === filter);
  const count = (list: readonly ProjectGroup[]) => list.reduce((n, g) => n + g.projects.length, 0);
  const options = [{ id: "all", label: t.everything, n: count(groups) }, ...groups.map((g) => ({ id: g.category.slug, label: g.category.slug === "more" ? t.moreGroup : g.category.title, n: g.projects.length }))];

  return (
    <>
      <div className={styles.filters} role="group" aria-label={t.showIn}>
        {options.map((o) => (
          <button key={o.id} aria-pressed={filter === o.id} onClick={() => router.replace(o.id === "all" ? path : `${path}?show=${o.id}`, { scroll: false })}>
            {o.label} <small>{o.n}</small>
          </button>
        ))}
      </div>
      <p className="sr" aria-live="polite">{t.shown(count(shown))}</p>
      <AnimatePresence mode="popLayout" initial={false}>
        {shown.map(({ category: c, projects }) => (
          <motion.section key={c.slug} layout="position" className={styles.group} aria-labelledby={`group-${c.slug}`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
            <header><h2 id={`group-${c.slug}`}>{c.slug === "more" ? t.moreGroup : c.title}</h2>{c.text && <p>{c.text}</p>}</header>
            <ul className={styles.grid}>{projects.map((p) => <li key={p.slug}><ProjectCard project={p} /></li>)}</ul>
          </motion.section>
        ))}
      </AnimatePresence>
    </>
  );
}
