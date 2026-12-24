import Image from "next/image";
import type { Shot } from "@/domain/project";
import styles from "./Gallery.module.css";

export function Gallery({ shots }: { shots: readonly Shot[] }) {
  if (!shots.length) return null;
  const tall = shots[0]!.height > shots[0]!.width;
  return (
    <div className={styles.gallery} data-tall={tall || undefined}>
      {shots.map((s) => <Image key={s.src} src={s.src} alt={s.alt} width={s.width} height={s.height} sizes={tall ? "(max-width: 700px) 60vw, 300px" : "(max-width: 900px) 92vw, 1000px"} style={s.width < 400 ? { maxWidth: 460 } : undefined} />)}
    </div>
  );
}
