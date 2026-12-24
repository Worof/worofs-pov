import type { Metadata } from "next";
import Image from "next/image";
import { PageTitle } from "@/components/ui/PageTitle";
import { profileRepository } from "@/repositories";
import styles from "./life.module.css";

export const metadata: Metadata = { title: "Life", description: "Coffee, photography, the river and the other things Worof Ahmed loves." };

export default async function LifePage() {
  const { interests } = await profileRepository.get();
  return (
    <>
      <PageTitle title="What’s in the cup"><p>The parts of me that don’t fit on a CV but end up in the work anyway.</p></PageTitle>
      <div className="wrap">
        {interests.map((it) => (
          <section key={it.id} id={it.id} className={styles.row}>
            <h2>{it.title}</h2>
            <div><p>{it.story}</p>{it.link && <p><a href={it.link.href}>{it.link.label}</a></p>}</div>
            {it.image ? <Image src={it.image.src} alt={it.image.alt} width={it.image.width} height={it.image.height} unoptimized /> : <Ring seed={it.id.length} />}
          </section>
        ))}
      </div>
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
