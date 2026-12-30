import { describe, expect, it } from "vitest";
import { AREAS, tourOf } from "@/features/scene/hotspots";
import { PAINTING, placeOn } from "@/features/scene/painting";
import { frameFor, nextOnTour, panelFor } from "@/features/scene/viewfinder";

const stage = { width: 1440, height: 900 };
const panel = { width: 330, height: 300 };

describe("viewfinder", () => {
  it("never leaves the stage", () => {
    const f = frameFor({ left: -40, top: 860, width: 200, height: 200 }, { left: 0, top: 0, ...stage });
    expect(f.left).toBeGreaterThanOrEqual(0);
    expect(f.top + f.height).toBeLessThanOrEqual(900);
  });
  it("opens the panel above when there is room", () => {
    const frame = { left: 600, top: 500, width: 100, height: 100 };
    expect(panelFor({ frame, stage, panel }).top + panel.height).toBeLessThan(frame.top);
  });
  it("goes beside the object when above would cover her face", () => {
    const frame = { left: 120, top: 600, width: 340, height: 200 };
    const at = panelFor({ frame, stage, panel, avoid: { left: 280, top: 160, width: 260, height: 200 } });
    expect(at.left).toBeGreaterThanOrEqual(frame.left + frame.width);
  });
  it("places things on the painting by its own pixels", () => {
    expect(placeOn({ x: 836, y: 0, w: 1672, h: 941 })).toEqual({ left: "50.000%", top: "0.000%", width: "100.000%", height: "100.000%" });
    for (const area of Object.values(AREAS)) {
      expect(area.x + area.w).toBeLessThanOrEqual(PAINTING.width);
      expect(area.y + area.h).toBeLessThanOrEqual(PAINTING.height);
    }
  });
  it("keeps the panel on a narrow stage", () => {
    const at = panelFor({ frame: { left: 10, top: 100, width: 380, height: 100 }, stage: { width: 400, height: 700 }, panel });
    expect(at.left).toBeGreaterThanOrEqual(16);
    expect(at.left + panel.width).toBeLessThanOrEqual(400);
  });
  it("tours every stop, then starts again", () => {
    const TOUR = tourOf([...Object.keys(AREAS), "boat"]);
    expect(TOUR).not.toContain("me");
    expect(TOUR.at(-1)).toBe("boat");
    const seen = TOUR.reduce<(string | null)[]>((s) => [...s, nextOnTour(TOUR, (s.at(-1) ?? null) as never)], []);
    expect(new Set(seen).size).toBe(TOUR.length);
    expect(nextOnTour([], null)).toBeNull();
  });
});
