import type { Row } from "./store";

/** Moves one row and returns only the rows whose number has to change. */
export function moved(rows: readonly Row[], id: string, by: -1 | 1): { id: string; position: number }[] {
  const from = rows.findIndex((r) => r.id === id), to = from + by;
  if (from < 0 || to < 0 || to >= rows.length) return [];
  const next = [...rows];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next.map((r, i) => ({ id: r.id, position: (i + 1) * 10, was: r.position })).filter((r) => r.position !== r.was).map(({ id: i, position }) => ({ id: i, position }));
}

export const positionFor = (rows: readonly Row[], addTo: "start" | "end" = "end") =>
  rows.length === 0 ? 10 : addTo === "start" ? Math.min(...rows.map((r) => r.position)) - 10 : Math.max(...rows.map((r) => r.position)) + 10;

/** The first free address: "coffee", then "coffee-2". */
export function freeSlug(wanted: string, taken: ReadonlySet<string>): string {
  const base = wanted || "untitled";
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}
