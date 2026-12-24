import type { Metadata } from "next";
import { cmsReady } from "@/cms/env";
import type { Entry } from "@/cms/fields";
import entries from "@/content/entries.json";
import { Studio } from "@/features/studio/Studio";

export const metadata: Metadata = { title: "Studio", robots: { index: false, follow: false } };

export default function StudioPage() {
  if (!cmsReady) return <main style={{ padding: 40 }}><h1>The studio needs its database</h1><p>Add the two Supabase values from .env.example to the host’s environment settings, then deploy again.</p></main>;
  return <Studio bundled={entries as Entry[]} />;
}
