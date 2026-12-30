import type { Area, HotspotId } from "@/domain/hotspot";

/** Where each object sits on the painting. What it says is content, and lives in the studio. */
export const AREAS: Readonly<Record<HotspotId, Area>> = {
  papers: { x: 450, y: 808, w: 340, h: 122 },
  laptop: { x: 138, y: 640, w: 384, h: 200 },
  me: { x: 330, y: 178, w: 204, h: 190 },
  camera: { x: 486, y: 712, w: 138, h: 100 },
  coffee: { x: 546, y: 338, w: 78, h: 112 },
  pens: { x: 40, y: 600, w: 100, h: 162 },
};

/** Where a new object waits until it is moved: on the river. */
const SOMEWHERE: Area = { x: 900, y: 470, w: 160, h: 120 };
export const placeOf = (id: HotspotId, moved: Readonly<Record<HotspotId, Area>>): Area => moved[id] ?? AREAS[id] ?? SOMEWHERE;

/** Where the title stands, as parts of the screen, on anything wider than a phone. */
export const TITLE = { x: 0.565, y: 0.17 };

const USUAL_TOUR = ["laptop", "camera", "coffee", "papers", "pens"];
/** The order in which the viewfinder looks around before anyone has touched it. It leaves her in peace. */
export const tourOf = (ids: readonly HotspotId[]) => [...USUAL_TOUR.filter((id) => ids.includes(id)), ...ids.filter((id) => id !== "me" && !USUAL_TOUR.includes(id))];
