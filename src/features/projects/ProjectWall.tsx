"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DISCIPLINES, DISCIPLINE_LABEL, type Project } from "@/domain/project";
import { countBy, filterProjects, parseFilter, type Filter } from "./filter";
import { ProjectCard } from "./ProjectCard";
import styles from "./ProjectWall.module.css";

/** The filter lives in the address, so any view of the wall can be shared. */
export function ProjectWall({ projects }: { projects: readonly Project[] }) {
  const router = useRouter();
  const path = usePathname();
  const filter = parseFilter(useSearchParams().get("show"));
  const shown = filterProjects(projects, filter);
  const options: { id: Filter; label: string }[] = [{ id: "all", label: "Everything" }, ...DISCIPLINES.map((d) => ({ id: d, label: DISCIPLINE_LABEL[d] }))];

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Show projects in">
        {options.map((o) => (
          <button key={o.id} aria-pressed={filter === o.id} onClick={() => router.replace(o.id === "all" ? path : `${path}?show=${o.id}`, { scroll: false })}>
            {o.label} <small>{countBy(projects, o.id)}</small>
          </button>
        ))}
      </div>
      <p className="sr" aria-live="polite">{shown.length} projects shown</p>
      <ul className={styles.grid}>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p) => (
            <motion.li key={p.slug} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
              <ProjectCard project={p} as="h2" />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
