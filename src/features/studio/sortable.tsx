"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import styles from "./studio.module.css";

/** The list with one item taken out and put back somewhere else. */
export function placed<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

const EDGE = 90;

/**
 * Dragging for any vertical list, with a mouse, a finger or the arrow keys. The list reorders while you drag, the page
 * scrolls when you reach its edge, and Escape puts everything back. `onOrder` gets the new order once, at the end.
 */
export function useSortable(ids: readonly string[], onOrder: (ids: string[]) => void) {
  const items = useRef(new Map<string, HTMLElement>());
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const order = drag?.order ?? ids;

  const start = (id: string, e: React.PointerEvent<HTMLElement>) => {
    const el = items.current.get(id);
    if (e.button || !el || drag) return;
    e.preventDefault();
    const pointer = e.pointerId, grab = e.clientY - el.getBoundingClientRect().top;
    let y = e.clientY, shift = 0, now = [...ids], frame = 0;
    setDrag({ id, order: now });

    const follow = () => {
      const me = items.current.get(id);
      if (!me) return;
      const box = me.getBoundingClientRect();
      shift = y - grab - (box.top - shift);
      me.style.transform = `translateY(${shift}px)`;
    };
    const tick = () => {
      const speed = y < EDGE ? y - EDGE : y > innerHeight - EDGE ? y - innerHeight + EDGE : 0;
      if (speed) scrollBy(0, speed / 4);
      follow();
      const me = items.current.get(id)?.getBoundingClientRect(), at = now.indexOf(id);
      if (me) {
        const middle = me.top + me.height / 2;
        const half = (i: number) => { const b = items.current.get(now[i]!)?.getBoundingClientRect(); return b ? b.top + b.height / 2 : NaN; };
        const to = at > 0 && middle < half(at - 1) ? at - 1 : at < now.length - 1 && middle > half(at + 1) ? at + 1 : at;
        if (to !== at) {
          now = placed(now, at, to);
          flushSync(() => setDrag({ id, order: now }));
          follow();
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const move = (ev: PointerEvent) => { if (ev.pointerId === pointer) y = ev.clientY; };
    const end = (keep: boolean) => {
      stop.current = null;
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key, true);
      const me = items.current.get(id);
      if (me) me.style.transform = "";
      setDrag(null);
      if (keep && now.some((x, i) => x !== ids[i])) onOrder(now);
    };
    const up = (ev: PointerEvent) => ev.pointerId === pointer && end(true);
    const cancel = (ev: PointerEvent) => ev.pointerId === pointer && end(false);
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") { ev.preventDefault(); end(false); } };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key, true);
    stop.current = () => end(false);
    frame = requestAnimationFrame(tick);
  };

  return {
    order,
    item: (id: string) => ({
      ref: (el: HTMLElement | null) => { if (el) items.current.set(id, el); else items.current.delete(id); },
      "data-dragging": drag?.id === id || undefined,
    }),
    /** The grip of one item. Its name is what a screen reader says. */
    grip: (id: string, name: string) => (
      <button
        type="button" className={styles.grip} aria-label={`Move ${name}. Drag it, or use the up and down arrow keys.`} title="Drag to move"
        onPointerDown={(e) => start(id, e)}
        onKeyDown={(e) => {
          const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0, from = ids.indexOf(id), to = from + by;
          if (!by) return;
          e.preventDefault();
          if (to < 0 || to >= ids.length) return;
          const me = e.currentTarget;
          onOrder(placed(ids, from, to));
          // Moving the row takes the focus away from it.
          requestAnimationFrame(() => me.focus());
        }}
      ><svg viewBox="0 0 12 20" aria-hidden="true"><path d="M1 1h3v3h-3zM8 1h3v3h-3zM1 8h3v3h-3zM8 8h3v3h-3zM1 15h3v3h-3zM8 15h3v3h-3z" /></svg></button>
    ),
  };
}

let made = 0;
const fresh = () => `k${++made}`;

/** Dragging for a list kept inside an entry, whose items have no names of their own. */
export function useSortableList<T>(list: readonly T[], onChange: (next: T[]) => void) {
  const [keys, setKeys] = useState<readonly string[]>(() => list.map(fresh));
  // The list can grow or be replaced from outside, for example when an upload ends.
  const known = keys.length === list.length ? keys : [...keys.slice(0, list.length), ...list.slice(keys.length).map(fresh)];
  if (known !== keys) setKeys(known);
  const change = (ids: readonly string[]) => { setKeys(ids); onChange(ids.map((k) => list[known.indexOf(k)]!)); };
  const sortable = useSortable(known, change);
  return {
    ...sortable,
    rows: sortable.order.map((key) => ({ key, index: known.indexOf(key), value: list[known.indexOf(key)]! })),
    remove: (key: string) => change(known.filter((k) => k !== key)),
    move: (from: number, to: number) => change(placed(known, from, to)),
  };
}
