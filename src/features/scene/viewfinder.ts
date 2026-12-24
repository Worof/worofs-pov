import type { HotspotId } from "@/domain/hotspot";

export interface Box { left: number; top: number; width: number; height: number }

/** Where the frame sits: the target plus some air, never outside the stage. */
export function frameFor(target: Box, stage: Box, air = 14): Box {
  const left = Math.max(6, target.left - stage.left - air);
  const top = Math.max(6, target.top - stage.top - air);
  const right = Math.min(stage.width - 6, target.left - stage.left + target.width + air);
  const bottom = Math.min(stage.height - 6, target.top - stage.top + target.height + air);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export interface PanelRequest {
  frame: Box;
  stage: { width: number; height: number };
  panel: { width: number; height: number };
  /** Something the panel should not cover if it has a choice: her face. */
  avoid?: Box;
  /** Height kept free for the site header. */
  ceiling?: number;
}

/** Puts the panel above the object, or beside it when there isn't room, and keeps it on stage. */
export function panelFor({ frame, stage, panel, avoid, ceiling = 84 }: PanelRequest): { left: number; top: number } {
  const gap = 14;
  const edge = 16;
  const clampX = (x: number) => Math.min(stage.width - panel.width - edge, Math.max(edge, x));
  const clampY = (y: number) => Math.min(stage.height - panel.height - edge, Math.max(ceiling, y));
  const middle = clampY(frame.top + frame.height / 2 - panel.height / 2);
  const above = { left: clampX(frame.left + frame.width / 2 - panel.width / 2), top: frame.top - panel.height - gap };
  const right = { left: frame.left + frame.width + gap, top: middle };
  const left = { left: frame.left - panel.width - gap, top: middle };
  const fits = (at: { left: number; top: number }) =>
    at.top >= ceiling && at.left >= edge && at.left + panel.width + edge <= stage.width;
  const covers = (at: { left: number; top: number }) =>
    !!avoid && at.left < avoid.left + avoid.width && at.left + panel.width > avoid.left && at.top < avoid.top + avoid.height && at.top + panel.height > avoid.top;
  const choices = [above, right, left].filter(fits);
  const best = choices.find((at) => !covers(at)) ?? choices[0] ?? { left: above.left, top: middle };
  return best;
}

export function nextOnTour(tour: readonly HotspotId[], current: HotspotId | null): HotspotId | null {
  if (!tour.length) return null;
  const i = current ? tour.indexOf(current) : -1;
  return tour[(i + 1) % tour.length] ?? null;
}
