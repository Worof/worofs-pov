import { describe, expect, it } from "vitest";
import { approach, blinkAt, poseAt } from "@/features/character/rig";

describe("character rig", () => {
  it("keeps the eyes open most of the time and always reopens them", () => {
    const samples = Array.from({ length: 6000 }, (_, i) => blinkAt(i / 100));
    expect(Math.max(...samples)).toBe(1);
    expect(samples.filter((b) => b > 0).length / samples.length).toBeLessThan(0.08);
    expect(blinkAt(0)).toBe(0);
  });
  it("turns the head towards the pointer, within limits", () => {
    expect(poseAt(0, { x: 1, y: 0 }).headX).toBeGreaterThan(poseAt(0, { x: -1, y: 0 }).headX);
    expect(poseAt(0, { x: 50, y: 50 })).toEqual(poseAt(0, { x: 1, y: 1 }));
  });
  it("moves the same distance at 60 and 120 frames a second", () => {
    const run = (fps: number) => Array.from({ length: fps }).reduce<number>((v) => approach(v, 1, 1 / fps), 0);
    expect(run(60)).toBeCloseTo(run(120), 6);
  });
});
