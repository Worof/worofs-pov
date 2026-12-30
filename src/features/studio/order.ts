import type { Row } from "./store";

/** Numbers rows by a new order and returns only the ones whose number has to change. */
export const renumbered = (rows: readonly Row[], ids: readonly string[]): { id: string; position: number }[] =>
  ids.flatMap((id, i) => { const row = rows.find((r) => r.id === id), position = (i + 1) * 10; return row && row.position !== position ? [{ id, position }] : []; });

export const positionFor = (rows: readonly Row[], addTo: "start" | "end" = "end") =>
  rows.length === 0 ? 10 : addTo === "start" ? Math.min(...rows.map((r) => r.position)) - 10 : Math.max(...rows.map((r) => r.position)) + 10;

/** The first free address: "coffee", then "coffee-2". */
export function freeSlug(wanted: string, taken: ReadonlySet<string>): string {
  const base = wanted || "untitled";
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}
