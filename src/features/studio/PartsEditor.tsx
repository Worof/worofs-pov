"use client";
import { typeOf } from "@/cms/schema";
import { clean } from "@/cms/clean";
import { arrange, PARTS, sectionPart, type Placed } from "@/domain/page";
import { useSortable } from "./sortable";
import type { Row } from "./store";
import styles from "./studio.module.css";

type Data = Record<string, unknown>;

/** The parts of one page as cards: drag them into order, or hide them. */
export function PartsEditor({ page, value, rows, onChange }: { page: string; value: unknown; rows: readonly Row[]; onChange(parts: Placed[]): void }) {
  const own = (PARTS[page] ?? []).map((p) => ({ id: p.id, label: p.label, href: `#${p.edit}`, action: "Edit what’s in it", note: "" }));
  const sections = rows.filter((r) => r.type === "section" && (r.data as Data).page === page).sort((a, b) => a.position - b.position)
    .map((r) => ({ id: sectionPart(r.slug), label: String((r.data as Data).title || "Section without a title"), href: `#section/${r.id}`, action: "Edit this section", note: r.status === "draft" ? "Draft" : "Your section" }));
  const parts = [...own, ...sections];
  const placed = arrange(parts.map((p) => p.id), (clean(typeOf("page").fields, { parts: value }) as { parts: Placed[] }).parts);
  const { order, item, grip } = useSortable(placed.map((p) => p.id), (ids) => onChange(ids.map((id) => placed.find((p) => p.id === id)!)));

  return (
    <fieldset className={styles.field}>
      <legend>Parts of the page</legend>
      <p className={styles.help}>Drag a part to move it. The title always stays on top.</p>
      <ul className={styles.parts}>
        <li className={styles.fixed}><span><b>{page === "home" ? "Hero" : "Title and introduction"}</b></span>{page === "home" && <a href="#hero">Edit the hero</a>}</li>
        {order.map((id) => {
          const part = parts.find((p) => p.id === id)!, hidden = placed.find((p) => p.id === id)!.hidden;
          return (
            <li key={id} {...item(id)} data-hidden={hidden || undefined}>
              {grip(id, part.label)}
              <span><b dir="auto">{part.label}</b>{part.note && <small>{part.note}</small>}</span>
              <a href={part.href}>{part.action}</a>
              <label className={styles.check}><input type="checkbox" checked={!hidden} onChange={(e) => onChange(placed.map((p) => (p.id === id ? { ...p, hidden: !e.target.checked } : p)))} />Show<span className="sr"> {part.label}</span></label>
            </li>
          );
        })}
      </ul>
      <p><a className={styles.add} href={`#section/new/${page}`}>Add a section of your own</a></p>
    </fieldset>
  );
}
