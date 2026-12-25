import { describe, expect, it } from "vitest";
import type { Certificate } from "@/domain/profile";
import { bend, earnedAt, route } from "@/features/certificates/route";

const c = (slug: string, when: string): Certificate => ({ slug, title: slug, issuer: "", when, topic: "ai", href: "", line: "" });

describe("the certificate map", () => {
  it("reads dates the way they are typed in the studio", () => {
    expect(earnedAt("December 2026")).toBeGreaterThan(earnedAt("August 2026")!);
    expect(earnedAt("2024")).toBeLessThan(earnedAt("February 2024")!);
    expect(earnedAt("")).toBeNull();
  });
  it("goes from the oldest to the newest, and keeps lost dates apart", () => {
    const { levels, side } = route([c("new", "December 2026"), c("also-new", "December 2026"), c("lost", ""), c("old", "August 2020")]);
    expect(levels.map((l) => [l.certificate.slug, l.year])).toEqual([["old", 2020], ["also-new", 2026], ["new", undefined]]);
    expect(side.map((s) => s.slug)).toEqual(["lost"]);
  });
  it("turns back at the end of each row", () => {
    expect([0, 3, 4, 7, 8].map((i) => bend(i, 4))).toEqual([
      { area: "1 / 1", turn: "0deg" }, { area: "1 / 4", turn: "90deg" }, { area: "2 / 4", turn: "180deg" }, { area: "2 / 1", turn: "90deg" }, { area: "3 / 1", turn: "0deg" },
    ]);
  });
});
