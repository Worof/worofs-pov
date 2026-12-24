import Image from "next/image";
import { PixelIcon, type Sprite } from "@/components/ui/PixelIcon";
import { Intro } from "@/components/ui/Intro";
import { Sections } from "@/features/sections/Sections";
import { profileRepository } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./life.module.css";

export const generateMetadata = () => metadataFor("life");

/** Interests without a photo get the sprite that suits them, or a cup of coffee. */
const SPRITE: Record<string, Sprite> = { learning: "laptop", culture: "pens" };

export default async function LifePage() {
  const [page, interests] = await Promise.all([builtInPage("life"), profileRepository.interests()]);
  return (
    <>
      <Intro page={page} />
      <div className="wrap">
        {interests.map((it) => (
          <section key={it.slug} id={it.slug} className={styles.row}>
            <h2 data-fx="wipe">{it.title}</h2>
            <div><p>{it.story}</p>{it.linkLabel && it.linkHref && <p><a href={it.linkHref}>{it.linkLabel}</a></p>}</div>
            {it.image ? <Image src={it.image.src} alt={it.image.alt} width={it.image.width} height={it.image.height} sizes="260px" /> : <PixelIcon name={SPRITE[it.slug] ?? "coffee"} className={styles.cup} />}
          </section>
        ))}
      </div>
      <Sections page="life" />
    </>
  );
}

