import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/content/site";
import { LightProvider, lightScript } from "@/features/light/light";
import { pageRepository, profileRepository } from "@/repositories";
import "./globals.css";

// Pixel lettering for headings and controls, in both scripts. Readex Pro carries everything meant to be read at length.
const titleLatin = localFont({ src: "../fonts/jersey-10-latin-400-normal.woff2", variable: "--f-title" });
// Finer pixels where the letters are smaller: controls are read, not looked at.
const controlLatin = localFont({ src: "../fonts/jersey-25-latin-400-normal.woff2", variable: "--f-control", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const pixelLatin = localFont({ src: "../fonts/jersey-15-latin-400-normal.woff2", variable: "--f-pixel-l", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const pixelArabic = localFont({ src: "../fonts/handjet-arabic-700-normal.woff2", variable: "--f-pixel-a", preload: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+200C-200E,U+FB50-FEFC" }] });
const readexLatin = localFont({ src: "../fonts/readex-pro-latin-wght-normal.woff2", weight: "160 700", variable: "--f-readex-l", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const readexArabic = localFont({ src: "../fonts/readex-pro-arabic-wght-normal.woff2", weight: "160 700", variable: "--f-readex-a", preload: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+200C-200E,U+FB50-FEFC" }] });

const family = (f: { style: { fontFamily: string } }) => f.style.fontFamily.split(",")[0];
const fontVars = {
  "--font-pixel": `${family(pixelLatin)}, ${family(pixelArabic)}`,
  "--font-title": family(titleLatin),
  "--font-control": `${family(controlLatin)}, ${family(pixelArabic)}`,
  "--font-readex": `${family(readexLatin)}, ${family(readexArabic)}`,
} as React.CSSProperties;

export async function generateMetadata(): Promise<Metadata> {
  const [settings, home] = await Promise.all([profileRepository.settings(), pageRepository.bySlug("home")]);
  return {
    metadataBase: new URL(site.url),
    title: { default: `${site.name} | ${site.owner}`, template: `%s | ${site.name}` },
    description: home?.description,
    authors: [{ name: site.owner }],
    openGraph: { title: site.name, description: settings.tagline, siteName: site.name, type: "website", locale: "en" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#f3f0e9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={fontVars} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: lightScript }} /></head>
      <body><LightProvider>{children}</LightProvider></body>
    </html>
  );
}
