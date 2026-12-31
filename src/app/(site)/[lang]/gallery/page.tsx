import { getImageProps } from "next/image";
import { Gallery } from "@/features/gallery/Gallery";
import { Parts } from "@/features/sections/Parts";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { builtInPage, metadataFor } from "@/repositories/page";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = ({ params }: Props) => metadataFor("gallery", params);

export default async function GalleryPage({ params }: Props) {
  const { lang } = await params;
  const [page, exhibits] = await Promise.all([builtInPage("gallery", lang), content(lang).profile.exhibits()]);
  const pictures = exhibits.map((x) => ({ ...x, print: getImageProps({ src: x.image.src, alt: "", width: 828, height: Math.round((828 * x.image.height) / x.image.width), quality: 75 }).props.src }));
  return <Parts page={page} lang={lang} own={{ walk: pictures.length > 0 && <Gallery title={page.title} intro={page.intro} pictures={pictures} /> }} />;
}
