import Image from "next/image";
import { Intro } from "@/components/ui/Intro";
import { Sections } from "@/features/sections/Sections";
import { profileRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./life.module.css";

export const generateMetadata = () => metadataFor("life");

export default async function LifePage() {
  const [page, interests] = await Promise.all([builtInPage("life"), profileRepository.interests()]);
  return (
    <>
      <Intro page={page} />
      <div className="wrap">
        {interests.map((it) => (
          <section key={it.slug} id={it.slug} className={styles.row}>
            <h2>{it.title}</h2>
            <div><p>{it.story}</p>{it.linkLabel && it.linkHref && <p><a href={it.linkHref}>{it.linkLabel}</a></p>}</div>
            {it.image ? <Image src={it.image.src} alt={it.image.alt} width={it.image.width} height={it.image.height} sizes="260px" /> : <Ring seed={it.slug.length} />}
          </section>
        ))}
      </div>
      <Sections page="life" />
    </>
  );
}

/** A coffee ring, the mark a cup leaves behind. */
function Ring({ seed }: { seed: number }) {
  return (
    <svg className={styles.ring} viewBox="0 0 200 200" aria-hidden="true" style={{ rotate: `${seed * 47}deg` }}>
      <circle cx="100" cy="100" r="78" pathLength="100" strokeDasharray="83 17" strokeWidth="9" /><circle cx="103" cy="98" r="69" pathLength="100" strokeDasharray="46 9 30 15" strokeWidth="3" /><circle cx="172" cy="30" r="5" className={styles.drop} /><circle cx="184" cy="46" r="3" className={styles.drop} />
    </svg>
  );
}
