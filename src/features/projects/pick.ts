import type { Clip, Shot } from "@/domain/media";

/** A picture with a name, a description or a link stands for a piece of work. */
export const isPiece = (s: Shot) => !!(s.title || s.text || s.href);

const ENOUGH = 3;

/**
 * What the Creative page shows of a project: the first three pieces, in the order set in the studio. Films come first and stand in a row of their own,
 * so two of them are enough. The rest waits on the project's page, and `total` says how much there is.
 */
export function best(p: { videos: readonly Clip[]; shots: readonly Shot[] }): { videos: readonly Clip[]; shots: readonly Shot[]; total: number; more: boolean } {
  const all = p.shots.some(isPiece) ? p.shots.filter(isPiece) : p.videos.length ? [] : p.shots;
  const videos = p.videos.slice(0, ENOUGH);
  const shots = videos.length > 1 ? [] : all.slice(0, ENOUGH);
  const total = p.videos.length + all.length;
  return { videos, shots, total, more: total > videos.length + shots.length };
}
