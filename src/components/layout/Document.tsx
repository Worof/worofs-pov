import localFont from "next/font/local";
import { dirOf, type Lang } from "@/i18n/lang";
import { LightProvider, lightScript } from "@/features/light/light";
import "@/app/globals.css";

// Pixel lettering for headings and controls, in both scripts. Readex Pro carries everything meant to be read at length.
const titleLatin = localFont({ src: "../../fonts/jersey-10-latin-400-normal.woff2", variable: "--f-title" });
// Finer pixels where the letters are smaller: controls are read, not looked at.
const controlLatin = localFont({ src: "../../fonts/jersey-25-latin-400-normal.woff2", variable: "--f-control", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const pixelLatin = localFont({ src: "../../fonts/jersey-15-latin-400-normal.woff2", variable: "--f-pixel-l", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const pixelArabic = localFont({ src: "../../fonts/handjet-arabic-700-normal.woff2", variable: "--f-pixel-a", preload: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+200C-200E,U+FB50-FEFC" }] });
const readexLatin = localFont({ src: "../../fonts/readex-pro-latin-wght-normal.woff2", weight: "160 700", variable: "--f-readex-l", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const readexArabic = localFont({ src: "../../fonts/readex-pro-arabic-wght-normal.woff2", weight: "160 700", variable: "--f-readex-a", preload: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+200C-200E,U+FB50-FEFC" }] });

const family = (f: { style: { fontFamily: string } }) => f.style.fontFamily.split(",")[0];
const fontVars = {
  "--font-pixel": `${family(pixelLatin)}, ${family(pixelArabic)}`,
  "--font-title": family(titleLatin),
  "--font-control": `${family(controlLatin)}, ${family(pixelArabic)}`,
  "--font-readex": `${family(readexLatin)}, ${family(readexArabic)}`,
} as React.CSSProperties;

/** The page around everything: fonts, day or night, language and reading direction. */
export function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} dir={dirOf(lang)} style={fontVars} suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- the app router has no next/head */}
      <head><script dangerouslySetInnerHTML={{ __html: lightScript }} /></head>
      <body><LightProvider>{children}</LightProvider></body>
    </html>
  );
}
