import Image from "next/image";
import { PixelIcon, type Sprite } from "@/components/ui/PixelIcon";
import { Intro } from "@/components/ui/Intro";
import { Sections } from "@/features/sections/Sections";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";
import styles from "./life.module.css";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("life", params);

/** Interests without a photo get the sprite that suits them, or a cup of coffee. */
const SPRITE: Record<string, Sprite> = { learning: "laptop", culture: "pens" };

export default async function LifePage({ params }: Props) {
  const { lang } = await params;
  const t = words(lang);
  const { profile } = content(lang);
  const [page, interests] = await Promise.all([builtInPage("life", lang), profile.interests()]);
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
      <Sections page="life" lang={lang} />
    </>
  );
}
