import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Document } from "@/components/layout/Document";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { site } from "@/content/site";
import { isLang, LANGS } from "@/i18n/lang";
import { content } from "@/repositories";

type Props = { params: Promise<{ lang: string }> };
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: "#f3f0e9" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { profile, pages } = content(lang);
  const [settings, home] = await Promise.all([profile.settings(), pages.bySlug("home")]);
  return {
    metadataBase: new URL(site.url),
    title: { default: `${settings.siteName} | ${settings.name}`, template: `%s | ${settings.siteName}` },
    description: home?.description,
    authors: [{ name: settings.name }],
    openGraph: { title: settings.siteName, description: settings.tagline, siteName: settings.siteName, type: "website", locale: lang === "ar" ? "ar_EG" : "en" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SiteLayout({ params, children }: Props & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Document lang={lang}><SiteFrame lang={lang}>{children}</SiteFrame></Document>;
}
