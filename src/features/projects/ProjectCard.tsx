import { type Project } from "@/domain/project";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { Cover } from "./Cover";
import styles from "./ProjectCard.module.css";

export function ProjectCard({ project, as: H = "h3" }: { project: Project; as?: "h2" | "h3" }) {
  const ar = isArabic(project.title);
  return (
    <ShutterLink href={`/work/${project.slug}`} className={styles.card}>
      <Cover project={project} />
      <H lang={ar ? "ar" : undefined}>{project.title}</H>
      <p>{project.kind}</p>
    </ShutterLink>
  );
}
