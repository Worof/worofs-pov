"use client";
import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo } from "react";
import { plain, type Lang } from "./lang";
import type { Rewrites } from "./text";
import { words } from "./words";

const Ctx = createContext({ lang: "en" as Lang, t: words("en") });

/** Tells everything inside which language the page is in, and which small texts were rewritten in the studio. */
export function LangProvider({ lang, rewrites, children }: { lang: Lang; rewrites?: Rewrites; children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, t: words(lang, rewrites) }), [lang, rewrites]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx).lang;
export const useWords = () => useContext(Ctx).t;
/** Where the visitor is, whatever the language. */
export const usePlainPath = () => plain(usePathname());
