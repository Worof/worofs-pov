import { INKS, SPRITES, type Sprite } from "./sprites";

export type { Sprite };

/** An icon chosen in the studio. One that no longer exists becomes a star. */
export const iconOf = (name: string): Sprite => (name in SPRITES ? (name as Sprite) : "star");

/** One sprite. Neighbouring cells of a colour become one stripe, which keeps the markup small. */
export function PixelIcon({ name, className }: { name: Sprite; className?: string }) {
  const paths = new Map<string, string>();
  SPRITES[name].forEach((row, y) => {
    for (const m of row.matchAll(/([^.])\1*/g)) paths.set(m[1]!, `${paths.get(m[1]!) ?? ""}M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`);
  });
  return (
    <svg viewBox="0 0 12 12" className={className} aria-hidden="true" shapeRendering="crispEdges">
      {[...paths].map(([ink, d]) => <path key={ink} data-ink={ink} fill={INKS[ink] ?? "currentColor"} d={d} />)}
    </svg>
  );
}
