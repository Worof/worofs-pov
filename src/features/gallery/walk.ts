/** The plan of the walk, in metres. The wall is an arc around a bay of the river; `s` is how far along the wall something is. */
export const WALL = 130;
export const PATH = WALL - 4;
export const RAIL = WALL - 7;
export const GAP = 3.7;
export const HIGH = 4.6;
/** How far the wall goes on before the first picture and after the last one. */
export const PAD = 9;
const EYE = 1.62, MIDDLE = 1.98, TALL = 2.05, WIDE = 2.6;

export type Vec = readonly [x: number, y: number, z: number];
export interface Pose { at: Vec; to: Vec }

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const along = (index: number) => index * GAP;
/** 1 when the wall is on the right, −1 when it is on the left, as an Arabic reader walks. */
export type Side = 1 | -1;
/** A point `r` metres from the middle of the bay. Walking on, the wall stays on the right. */
export const point = (s: number, r: number, y = 0, side: Side = 1): Vec => [side * r * Math.cos(s / WALL), y, -r * Math.sin(s / WALL)];
/** Turns something flat to face the river. */
export const facing = (s: number, side: Side = 1) => Math.atan2(-side * Math.cos(s / WALL), Math.sin(s / WALL));

/** A picture keeps its shape and fits its place on the wall. */
export function hang(width: number, height: number) {
  const k = Math.min(TALL / height, WIDE / width);
  return { w: width * k, h: height * k, y: MIDDLE };
}

const portrait = (aspect: number) => aspect < 0.9;
export const lens = (aspect: number) => (portrait(aspect) ? 78 : 54);

/** Where you stand while walking past picture number `index`, which can be between two. */
export function walking(index: number, aspect: number, side: Side = 1): Pose {
  const narrow = portrait(aspect), s = along(index) - (narrow ? 7.4 : 5.8), a = s / WALL, yaw = narrow ? 0.09 : 0.1;
  const at = point(s, narrow ? PATH + 0.4 : PATH, EYE, side);
  // `on` is the way ahead, `out` is towards the wall.
  const on = [-side * Math.sin(a), -Math.cos(a)] as const, out = [side * Math.cos(a), -Math.sin(a)] as const;
  return { at, to: [at[0] + (on[0] * Math.cos(yaw) + out[0] * Math.sin(yaw)) * 10, EYE + (narrow ? -0.4 : 0.25), at[2] + (on[1] * Math.cos(yaw) + out[1] * Math.sin(yaw)) * 10] };
}

/** Where you stand to look at one picture: far enough back to see all of it, with `room` of the screen kept free for words. */
export function looking(index: number, size: { w: number; h: number; y: number }, aspect: number, room: { x: number; y: number }, side: Side = 1): Pose {
  const half = Math.tan((lens(aspect) * Math.PI) / 360), s = along(index);
  const back = Math.max((size.h / 2 + 0.2) / (half * (1 - room.y)), (size.w / 2 + 0.2) / (half * aspect * (1 - room.x)));
  return { at: point(s, WALL - Math.min(back + 0.1, WALL - RAIL + 1.5), size.y, side), to: point(s, WALL, size.y, side) };
}

/** How far out on the river the boat sails, how far apart its islands are, and how far ahead the next one waits. */
export const SAIL = WALL - 27;
export const LEG = 21;
export const AHEAD = 13;
/** Where you sit in the boat, `index` islands into the story, once it has left the stop at `dock`. */
export function sailing(index: number, dock: number, aspect: number, side: Side = 1): Pose {
  const narrow = portrait(aspect), s = dock + index * LEG, a = s / WALL, yaw = narrow ? 0.3 : 0.12, at = point(s, SAIL, 0.55, side);
  const on = [-side * Math.sin(a), -Math.cos(a)] as const, out = [side * Math.cos(a), -Math.sin(a)] as const;
  return { at, to: [at[0] + (on[0] * Math.cos(yaw) + out[0] * Math.sin(yaw)) * 10, narrow ? 0.1 : 0.9, at[2] + (on[1] * Math.cos(yaw) + out[1] * Math.sin(yaw)) * 10] };
}
/** The middle of island number `index`. */
export const islandAt = (index: number, dock: number, side: Side = 1) => point(dock + index * LEG + AHEAD, SAIL + 5.4, 0, side);

/** How far the page is scrolled, as a picture number, and back. */
export const indexAt = (scrolled: number, length: number, count: number) => (length > 0 ? clamp(scrolled / length, 0, 1) * Math.max(0, count - 1) : 0);
export const scrollFor = (index: number, length: number, count: number) => (count > 1 ? (clamp(index, 0, count - 1) / (count - 1)) * length : 0);
