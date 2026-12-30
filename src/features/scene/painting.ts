import type { Area } from "@/domain/hotspot";

/** The scene is one painting. Everything placed on it is measured in the painting’s own pixels. */
export const PAINTING = { width: 1672, height: 941 } as const;


/** Turns an area of the painting into CSS percentages, so it stays put at any size or crop. */
export function placeOn({ x, y, w, h }: Area, { width, height } = PAINTING) {
  const pct = (part: number, whole: number) => `${((part / whole) * 100).toFixed(3)}%`;
  return { left: pct(x, width), top: pct(y, height), width: pct(w, width), height: pct(h, height) };
}
