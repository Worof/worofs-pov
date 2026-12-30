/** Marks writing whose language differs from what surrounds it. */
export const langOf = (text?: string) => (text && isArabic(text) ? "ar" : undefined);
export const isArabic = (text: string) => /[\u0600-\u06FF]/.test(text);

/** An address as typed by a person: Arabic slugs arrive percent-encoded, and a broken one shouldn't crash the page. */
export function readSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
