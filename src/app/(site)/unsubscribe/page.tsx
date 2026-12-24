import type { Metadata } from "next";
import { Leave } from "@/features/newsletter/Leave";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default function UnsubscribePage() {
  return <Leave />;
}
