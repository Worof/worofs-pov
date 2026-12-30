import type { Metadata } from "next";
import { Document } from "@/components/layout/Document";
import { site } from "@/content/site";

export const metadata: Metadata = { metadataBase: new URL(site.url), title: { default: site.name, template: `%s | ${site.name}` } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <Document lang="en">{children}</Document>;
}
