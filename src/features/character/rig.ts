/**
 * The rig: pure functions from time and pointer to a pose. No DOM, no WebGL, so it can be unit-tested.
 * Distances are in artwork pixels (the drawing is 544 × 1500).
 */
export const ART = { width: 544, height: 1500 } as const;
/** Where the closed-eyes patch sits on the artwork. */
export const BLINK_PATCH = { x: 168.9, y: 68.8, width: 150.2, height: 75.1 } as const;

export interface Pose {
  breath: number;
  lean: number;
  headTilt: number;
  headX: number;
  headY: number;
  scarf: number;
  cup: number;
  blink: number;
}

export interface Look {
  /** Pointer relative to the face, from -1 to 1 on each axis. */
  x: number;
  y: number;
}

const BLINK_EVERY = 4.3;
const BLINK_TIME = 0.19;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 0 = open, 1 = closed. Every third blink is a double. */
export function blinkAt(t: number): number {
  const n = Math.floor(t / BLINK_EVERY);
  const into = t - n * BLINK_EVERY;
  const pulse = (start: number) => {
    const k = (into - start) / BLINK_TIME;
    return k <= 0 || k >= 1 ? 0 : clamp(Math.sin(k * Math.PI) * 1.6, 0, 1);
  };
  return Math.max(pulse(2.2), n % 3 === 2 ? pulse(2.52) : 0);
}

export function poseAt(t: number, look: Look): Pose {
  const x = clamp(look.x, -1, 1);
  const y = clamp(look.y, -1, 1);
  const breath = Math.sin(t * 1.55);
  return {
    breath,
    lean: Math.sin(t * 0.52) * 3.2,
    headTilt: x * 0.05 + Math.sin(t * 0.7) * 0.012,
    headX: x * 6,
    headY: y * 4 - breath * 0.6,
    scarf: Math.sin(t * 1.15) * 7 + Math.sin(t * 2.3 + 1) * 2.4,
    cup: Math.sin(t * 0.8 + 0.6) * 3.5,
    blink: blinkAt(t),
  };
}

/** Eases a value towards a target at the same speed on any refresh rate. */
export const approach = (from: number, to: number, dt: number, speed = 5) => from + (to - from) * (1 - Math.exp(-dt * speed));
