import { describe, expect, it } from "vitest";
import { hang, indexAt, lens, looking, point, RAIL, scrollFor, walking, WALL } from "@/features/gallery/walk";
import { content } from "@/repositories";

const from = (p: readonly number[]) => Math.hypot(p[0]!, p[2]!);

describe("the walk", () => {
  it("keeps you between the wall and the water, at every step and on both sides", () => {
    for (const side of [1, -1] as const) for (const aspect of [0.46, 1.6, 2.2]) for (let i = 0; i <= 17; i += 0.5) {
      const r = from(walking(i, aspect, side).at);
      expect(r).toBeGreaterThan(RAIL + 1);
      expect(r).toBeLessThan(WALL - 1);
      expect(Math.sign(walking(i, aspect, side).at[0])).toBe(side);
    }
  });
  it("fits any picture on the wall without changing its shape", () => {
    for (const [w, h] of [[1400, 728], [540, 960], [640, 640]] as const) { const s = hang(w, h); expect(s.w / s.h).toBeCloseTo(w / h); expect(s.w).toBeLessThanOrEqual(2.6); expect(s.h).toBeLessThanOrEqual(2.05); }
  });
  it("stands far enough back to see a whole picture, in front of it", () => {
    const size = hang(900, 1200), { at, to } = looking(3, size, 1.6, { x: 0.3, y: 0.2 }), away = Math.hypot(at[0] - to[0], at[2] - to[2]);
    expect(away * Math.tan((lens(1.6) * Math.PI) / 360) * 2).toBeGreaterThan(size.h);
    point(3 * 3.7, WALL).forEach((v, i) => i !== 1 && expect(to[i]).toBeCloseTo(v));
  });
  it("turns scrolling into places and back", () => {
    expect([0, 5, 17].map((i) => indexAt(scrollFor(i, 8000, 18), 8000, 18))).toEqual([0, 5, 17].map((i) => expect.closeTo(i, 6)));
    expect([indexAt(-50, 8000, 18), indexAt(9999, 8000, 18), indexAt(10, 0, 18), scrollFor(3, 100, 1)]).toEqual([0, 17, 0, 0]);
  });
  it("leads every picture to a page that exists", async () => {
    const { profile, projects } = content("en"), known = new Set([...(await projects.all()).map((p) => `/work/${p.slug}`), "/creative#photos", "/life"]);
    for (const x of await profile.exhibits()) expect([x.slug, known.has(x.href)]).toEqual([x.slug, true]);
  });
});
