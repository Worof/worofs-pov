/** The site speaks two languages. English lives at the plain address, Arabic under /ar. */
export const LANGS = ["en", "ar"] as const;
export type Lang = (typeof LANGS)[number];

export const isLang = (s: string): s is Lang => (LANGS as readonly string[]).includes(s);
export const dirOf = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");

/** An address without its language: "/ar/work" and "/en/work" are both "/work". */
export const plain = (path: string) => path.replace(/^\/(?:ar|en)(?=\/|$|[?#])/, "").replace(/^(?=[^/]|$)/, "/");

/** The same place in the given language. Other sites, files and the studio stay as they are, and doing it twice changes nothing. */
export function localize(lang: Lang, href: string): string {
  if (!/^\/(?!\/)/.test(href) || /^\/(?:studio|api|newsletter)(?=\/|$|[?#])/.test(href) || /^[^?#]*\.[a-z0-9]+(?:[?#]|$)/i.test(href)) return href;
  const path = plain(href);
  return lang === "en" ? path : path === "/" ? "/ar" : `/ar${path.replace(/^\/(?=[?#])/, "")}`;
}
