"use client";
import { PageTitle } from "@/components/ui/PageTitle";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { useWords } from "@/i18n/context";

export function OutOfFrame() {
  const t = useWords();
  return <PageTitle title={t.lostTitle} role="lost"><p>{t.lostText}</p><p><ShutterLink className="btn" href="/">{t.lostGo}</ShutterLink></p></PageTitle>;
}
