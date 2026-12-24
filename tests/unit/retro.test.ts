import { describe, expect, it } from "vitest";
import { INKS, SPRITES } from "@/components/ui/sprites";
import entries from "@/content/entries.json";
import { toolSprite } from "@/features/projects/tool-sprite";
import { TUNES, type Note, type Tune } from "@/features/sound/tunes";

describe("sprites", () => {
  it.each(Object.entries(SPRITES))("%s is 12 × 12 and uses known colours", (_name, rows) => {
    expect(rows.map((r) => r.length)).toEqual(Array(12).fill(12));
    expect([...new Set(rows.join(""))].filter((c) => c !== "." && c !== "#" && !INKS[c])).toEqual([]);
  });
  it("gives every tool its own picture", () => {
    const tools = entries.filter((e) => e.type === "tool").flatMap((e) => (e.data as unknown as { tools: string[] }).tools);
    const pictures = tools.map(toolSprite);
    expect(tools.filter((_, i) => pictures[i] === "gem" || pictures[i] === "star")).toEqual([]);
    expect(pictures.filter((p, i) => pictures.indexOf(p) !== i)).toEqual([]);
  });
  it("gives a new tool something too", () => expect(["gem", "star"]).toContain(toolSprite("Something new")));
});

describe("sounds", () => {
  it.each(Object.entries(TUNES) as [string, Tune][])("%s is quiet and short", (_name, tune) => {
    expect(tune.volume).toBeLessThanOrEqual(0.15);
    expect(Math.max(...tune.notes.map(([, at, length]: Note) => at + length))).toBeLessThan(1);
  });
});
