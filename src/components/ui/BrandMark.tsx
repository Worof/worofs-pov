import Image from "next/image";
import type { Brand } from "@/domain/media";
import { isArabic } from "@/lib/text";
import styles from "./BrandMark.module.css";

/** A brand's own logo on a white tile, or its name in plain type until there is one. */
export function BrandMark({ brand, size = "small" }: { brand: Brand; size?: "small" | "large" }) {
  const { logo } = brand;
  return (
    <span className={styles.mark} data-size={size}>
      {logo ? <Image src={logo.src} alt={brand.title} width={logo.width} height={logo.height} sizes="240px" /> : <b lang={isArabic(brand.title) ? "ar" : undefined}>{brand.title}</b>}
    </span>
  );
}
