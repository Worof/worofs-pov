/** Marks writing whose language differs from what surrounds it. */
export const langOf = (text?: string) => (text && isArabic(text) ? "ar" : undefined);
/** The language most of a text is in: one Arabic name doesn’t make an English answer Arabic. */
export const mostly = (text: string): "ar" | "en" => ((text.match(/[\u0600-\u06FF]/g)?.length ?? 0) > (text.replace(/\]\([^)]*\)/g, "").match(/[a-z]/gi)?.length ?? 0) ? "ar" : "en");
export const isArabic = (text: string) => /[\u0600-\u06FF]/.test(text);

/** An address as typed by a person: Arabic slugs arrive percent-encoded, and a broken one shouldn't crash the page. */
export function readSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
