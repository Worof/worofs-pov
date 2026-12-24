import Image from "next/image";
import type { Shot } from "@/domain/media";
import styles from "./Gallery.module.css";

/** Phone screens scroll sideways; everything else fills rows of equal height, never larger than the original. */
export function Gallery({ shots }: { shots: readonly Shot[] }) {
  if (!shots.length) return null;
  const phones = shots.every((s) => s.width / s.height < 0.6);
  return (
    <div className={styles.gallery} data-phones={phones || undefined}>
      {shots.map((s) => {
        const ratio = s.width / s.height;
        return <Image key={s.src} src={s.src} alt={s.alt} width={s.width} height={s.height} sizes={phones ? "(max-width: 700px) 60vw, 300px" : "(max-width: 700px) 92vw, 700px"} style={phones ? undefined : { flex: `${ratio} 1 ${ratio * 260}px`, maxWidth: Math.max(s.width, 640) }} />;
      })}
    </div>
  );
}
