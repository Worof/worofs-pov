import type { Certificate } from "@/domain/profile";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

const ARABIC = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/** "December 2026", or "ديسمبر 2026", becomes a number that sorts. No year means no place on the route. */
export function earnedAt(when: string): number | null {
  const year = /\b(?:19|20)\d{2}\b/.exec(when);
  if (!year) return null;
  return Number(year[0]) * 12 + Math.max(0, MONTHS.findIndex((m, i) => when.toLowerCase().includes(m) || when.includes(ARABIC[i]!)));
}

export interface Level { certificate: Certificate; /** Set on the first level of each year. */ year?: number }

/** The certificates in the order they were earned, and the ones whose date is lost. Within a month, the first in the studio's list comes last. */
export function route(all: readonly Certificate[]): { levels: Level[]; side: Certificate[] } {
  const dated = all.map((certificate, i) => ({ certificate, i, at: earnedAt(certificate.when) }));
  const sorted = dated.flatMap((d) => (d.at === null ? [] : [{ ...d, at: d.at }])).sort((a, b) => a.at - b.at || b.i - a.i);
  let last = 0;
  const levels = sorted.map(({ certificate, at }) => {
    const year = Math.floor(at / 12), first = year !== last;
    last = year;
    return first ? { certificate, year } : { certificate };
  });
  return { levels, side: dated.filter((d) => d.at === null).map((d) => d.certificate) };
}

/** Where stop `i` stands on a river that turns back at the end of every row, and which way the water leaves it. */
export function bend(i: number, across: number): { area: string; turn: string } {
  const row = Math.floor(i / across), along = i % across, back = row % 2 === 1;
  return { area: `${row + 1} / ${back ? across - along : along + 1}`, turn: along === across - 1 ? "90deg" : back ? "180deg" : "0deg" };
}
