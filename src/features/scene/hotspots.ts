import type { HotspotId } from "@/domain/hotspot";
import type { Area } from "./painting";

/** Where each object sits on the painting. What it says is content, and lives in the studio. */
export const AREAS: Record<HotspotId, Area> = {
  papers: { x: 450, y: 808, w: 340, h: 122 },
  laptop: { x: 138, y: 640, w: 384, h: 200 },
  me: { x: 330, y: 178, w: 204, h: 190 },
  camera: { x: 486, y: 712, w: 138, h: 100 },
  coffee: { x: 546, y: 338, w: 78, h: 112 },
  pens: { x: 40, y: 600, w: 100, h: 162 },
};

/** The order in which the viewfinder looks around before anyone has touched it. */
export const TOUR: readonly HotspotId[] = ["laptop", "camera", "coffee", "papers", "pens"];
