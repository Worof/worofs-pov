import { PixelIcon, type Sprite } from "@/components/ui/PixelIcon";
import styles from "./Actor.module.css";

/** Who stands next to each page's title, and what they do there. */
const CAST = {
  about: { sprite: "flag", act: "wave", prop: "star" },
  work: { sprite: "laptop", act: "type", prop: "braces" },
  creative: { sprite: "camera", act: "flash", prop: "star" },
  life: { sprite: "coffee", act: "sip", prop: "heart" },
  tools: { sprite: "pencil", act: "write", prop: "gem" },
  services: { sprite: "briefcase", act: "type", prop: "star" },
  pov: { sprite: "book", act: "float", prop: "heart" },
  lost: { sprite: "ghost", act: "float", prop: "star" },
} as const satisfies Record<string, { sprite: Sprite; act: string; prop: Sprite }>;

export type Role = keyof typeof CAST;
export const isRole = (name: string): name is Role => name in CAST;

export function Actor({ role, icon }: { role?: Role; icon?: Sprite }) {
  const { sprite: usual, act, prop } = role ? CAST[role] : { sprite: "star", act: "float", prop: "star" } as const;
  const sprite = icon ?? usual;
  return (
    <div className={styles.actor} data-act={act} aria-hidden="true">
      <span className={styles.lead}><PixelIcon name={sprite} /></span>
      <span className={styles.prop}><PixelIcon name={prop} /></span>
      <span className={styles.prop}><PixelIcon name={prop} /></span>
      <i className={styles.ground} />
    </div>
  );
}
