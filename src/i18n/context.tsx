"use client";
import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";
import { plain, type Lang } from "./lang";
import { words } from "./words";

const Ctx = createContext<Lang>("en");

/** Tells everything inside which language the page is in. */
export const LangProvider = ({ lang, children }: { lang: Lang; children: React.ReactNode }) => <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
export const useLang = () => useContext(Ctx);
export const useWords = () => words(useContext(Ctx));
/** Where the visitor is, whatever the language. */
export const usePlainPath = () => plain(usePathname());
