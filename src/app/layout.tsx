import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/content/site";
import { LightProvider, lightScript } from "@/features/light/light";
import { pageRepository, profileRepository } from "@/repositories";
import "./globals.css";

// Rakkas comes from Egyptian film-poster lettering. Both faces cover Latin and Arabic.
const rakkasLatin = localFont({ src: "../fonts/rakkas-latin-400-normal.woff2", variable: "--f-rakkas-l", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const rakkasArabic = localFont({ src: "../fonts/rakkas-arabic-400-normal.woff2", variable: "--f-rakkas-a", preload: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+200C-200E,U+FB50-FEFC" }] });
const readexLatin = localFont({ src: "../fonts/readex-pro-latin-wght-normal.woff2", weight: "160 700", variable: "--f-readex-l", declarations: [{ prop: "unicode-range", value: "U+0000-05FF,U+1E00-22FF" }] });
const readexArabic = localFont({ src: "../fonts/readex-pro-arabic-wght-normal.woff2", weight: "160 700", variable: "--f-readex-a", preload: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+200C-200E,U+FB50-FEFC" }] });

const family = (f: { style: { fontFamily: string } }) => f.style.fontFamily.split(",")[0];
const fontVars = {
  "--font-rakkas": `${family(rakkasLatin)}, ${family(rakkasArabic)}`,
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
