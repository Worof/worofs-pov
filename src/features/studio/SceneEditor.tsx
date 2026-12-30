"use client";
/* eslint-disable @next/next/no-img-element -- the painting itself, or a picture uploaded a second ago */
import { useRef } from "react";
import { clean } from "@/cms/clean";
import type { Option } from "@/cms/fields";
import { typeOf } from "@/cms/schema";
import type { Hero } from "@/domain/frame";
import type { Area } from "@/domain/hotspot";
import { placeOf, TITLE } from "@/features/scene/hotspots";
import { PAINTING, placeOn } from "@/features/scene/painting";
import styles from "./studio.module.css";

const clamp = (v: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, v)) * 1000) / 1000;
const { width: W, height: H } = PAINTING;

/** The hero as a picture you can touch: drag the title and the objects to where they belong. */
export function SceneEditor({ data, objects, onChange }: { data: Record<string, unknown>; objects: readonly Option[]; onChange(scene: Hero["scene"]): void }) {
  const stage = useRef<HTMLDivElement>(null);
  const hero = clean(typeOf("hero").fields, data) as unknown as Hero;
  const { scene } = hero;
  const title = scene.title ?? TITLE;
  const latest = useRef(scene);
  latest.current = scene; // eslint-disable-line react-hooks/refs -- a drag outlives the render it began in

  const setTitle = (x: number, y: number) => onChange({ ...latest.current, title: { x: clamp(x, 0, 0.62), y: clamp(y, 0.08, 0.75) } });
  const setArea = (id: string, a: Area) => {
    const w = clamp(Math.round(a.w), 40, W), h = clamp(Math.round(a.h), 40, H);
    onChange({ ...latest.current, areas: { ...latest.current.areas, [id]: { w, h, x: clamp(Math.round(a.x), 0, W - w), y: clamp(Math.round(a.y), 0, H - h) } } });
  };
  /** Calls back with how far the pointer has gone, as parts of the stage. */
  const drag = (e: React.PointerEvent<HTMLElement>, go: (dx: number, dy: number) => void) => {
    if (e.button) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.focus();
    const box = stage.current!.getBoundingClientRect(), { pointerId, clientX, clientY } = e, el = e.currentTarget;
    el.setPointerCapture(pointerId);
    const move = (ev: PointerEvent) => go((ev.clientX - clientX) / box.width, (ev.clientY - clientY) / box.height);
    const end = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  };
  const step = (e: React.KeyboardEvent, go: (dx: number, dy: number) => void) => {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!by) return;
    e.preventDefault();
    go(by[0], by[1]);
  };

  return (
    <fieldset className={styles.field}>
      <legend>Places on the painting</legend>
      <p className={styles.help}>Drag the title or a box. Pull a box’s corner to resize it. With the keyboard: arrow keys move, Shift and arrow keys resize. On phones the title keeps its place above the picture.</p>
      <div ref={stage} className={styles.scene} role="group" aria-label="The hero">
        <img src={hero.image?.src ?? "/scene/nile-small.webp"} alt="" draggable={false} />
        {objects.map((o) => {
          const a = placeOf(o.value, scene.areas);
          return (
            <div
              key={o.value} role="button" tabIndex={0} className={styles.spot} style={placeOn(a)} aria-label={`Move ${o.label}`}
              onPointerDown={(e) => drag(e, (dx, dy) => setArea(o.value, { ...a, x: a.x + dx * W, y: a.y + dy * H }))}
              onKeyDown={(e) => step(e, (dx, dy) => setArea(o.value, e.shiftKey ? { ...a, w: a.w + dx * 10, h: a.h + dy * 10 } : { ...a, x: a.x + dx * 10, y: a.y + dy * 10 }))}
            >
              <b dir="auto">{o.label}</b>
              <i onPointerDown={(e) => drag(e, (dx, dy) => setArea(o.value, { ...a, w: a.w + dx * W, h: a.h + dy * H }))} />
            </div>
          );
        })}
        <div
          role="button" tabIndex={0} className={styles.sceneTitle} style={{ left: `${title.x * 100}%`, top: `${title.y * 100}%` }} aria-label="Move the title"
          onPointerDown={(e) => drag(e, (dx, dy) => setTitle(title.x + dx, title.y + dy))}
          onKeyDown={(e) => step(e, (dx, dy) => setTitle(title.x + dx * 0.01, title.y + dy * 0.01))}
        ><strong dir="auto">{hero.title}</strong><span dir="auto">{hero.tagline}</span></div>
      </div>
      <div className={styles.tools}>
        <button type="button" disabled={!scene.title && !Object.keys(scene.areas).length} onClick={() => onChange({ areas: {} })}>Put everything back</button>
        <a className={styles.add} href="#hotspot">Edit what the objects say</a>
      </div>
    </fieldset>
  );
}
