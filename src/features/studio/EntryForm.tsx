"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { problems, slugify } from "@/cms/clean";
import type { EntryStatus, EntryType } from "@/cms/fields";
import { BUILT_IN, hrefOf, RESERVED } from "@/domain/page";
import { Contrast } from "./Contrast";
import { Live } from "./Live";
import { PartsEditor } from "./PartsEditor";
import { SceneEditor } from "./SceneEditor";
import { WordsEditor, type Texts } from "./WordsEditor";
import { Arabic, tidy } from "./Arabic";
import { Fields, type Tools } from "./fields";
import { freeSlug, positionFor } from "./order";
import { Preview, canPreview } from "./Preview";
import type { Row, StudioStore } from "./store";
import { StudioError } from "./store";
import styles from "./studio.module.css";
import { keep, forget, recall } from "./working-copy";

interface Props {
  type: EntryType;
  row?: Row;
  /** What a new entry already knows, such as the page a section was added from. */
  start?: Record<string, unknown>;
  rows: readonly Row[];
  store: StudioStore;
  tools: Tools;
  onSaving(): void;
  onSaved(row: Row, note: string): void;
  onRemoved(row: Row): void;
}
interface Work {
  slug: string;
  data: Record<string, unknown>;
}

const title = (data: Record<string, unknown>) => (typeof data.title === "string" ? data.title.trim() : "");

export function EntryForm({ type, row, start, rows, store, tools, onSaving, onSaved, onRemoved }: Props) {
  const key = `${type.id}/${row?.id ?? "new"}`;
  const stored = useMemo<Work>(() => ({ slug: row?.slug ?? "", data: (row?.data as Work["data"]) ?? start ?? {} }), [row, start]);
  const [work, setWork] = useState<Work>(() => recall<Work>(key) ?? stored);
  const [restored, setRestored] = useState(() => recall<Work>(key) !== null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [preview, setPreview] = useState(false);
  const confirm = useRef<HTMLDialogElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const dirty = JSON.stringify(work) !== JSON.stringify(stored);
  const live = row?.status === "published";
  const builtIn = type.id === "page" && !!row && (BUILT_IN as readonly string[]).includes(row.slug);
  const locked = type.fixed || type.single || builtIn;

  // Every keystroke is kept on this device until it is saved, so a closed tab or a lost connection costs nothing.
  useEffect(() => {
    if (dirty) keep(key, work);
    else forget(key);
  }, [dirty, key, work]);
  useEffect(() => {
    if (errors.length) alert.current?.focus();
  }, [errors]);

  const save = async (status: EntryStatus) => {
    const found = status === "published" ? problems(type.fields, work.data) : [];
    const taken = new Set(rows.filter((r) => r.type === type.id && r.id !== row?.id).map((r) => r.slug));
    const typed = slugify(work.slug);
    const slug = type.addressed && typed ? typed : (row?.slug ?? freeSlug(slugify(title(work.data)) || type.id, type.id === "page" ? new Set([...taken, ...RESERVED]) : taken));
    if (taken.has(slug)) found.push("Something else already uses this address.");
    if (type.id === "page" && !row && RESERVED.includes(slug)) found.push(`The address /${slug} belongs to another page.`);
    setErrors(found);
    if (found.length) return;
    setBusy(true);
    onSaving();
    try {
      const mine = rows.filter((r) => r.type === type.id);
      const saved = await store.save({ id: row?.id, type: type.id, slug, status, position: row?.position ?? positionFor(mine, type.addTo), data: tidy(type, work.data) });
      forget(key);
      setWork((w) => ({ ...w, slug: saved.slug }));
      const shows = status === "published" || live;
      const fresh = shows && (await store.publish());
      onSaved(saved, status === "draft" ? (live ? "Taken off the site and kept as a draft." : "Draft saved. Only you can see it.") : fresh ? "Published. It’s on the site now." : "Saved. The site will show it within five minutes.");
    } catch (e) {
      setErrors([e instanceof StudioError ? e.message : "It didn’t save. Your changes are kept on this device. Try again."]);
    } finally {
      setBusy(false);
    }
  };

  const inMenu = (Array.isArray(work.data.menu) ? work.data.menu : []) as { href?: string }[];
  const addable = type.id === "header" ? tools.options("page").filter((p) => rows.some((r) => r.type === "page" && r.slug === p.value && r.status === "published") && !inMenu.some((l) => l.href === hrefOf(p.value))) : [];
  const put = (name: string, value: unknown) => setWork((w) => ({ ...w, data: { ...w.data, [name]: value } }));

  const remove = async () => {
    if (!row) return;
    setBusy(true);
    try {
      await store.remove(row.id);
      forget(key);
      if (live) await store.publish();
      onRemoved(row);
    } catch (e) {
      setErrors([e instanceof StudioError ? e.message : "It wasn’t deleted. Try again."]);
      confirm.current?.close();
      setBusy(false);
    }
  };

  if (preview) {
    return (
      <div className={styles.preview}>
        <div className={styles.bar}><button type="button" className="btn" onClick={() => setPreview(false)}>Back to editing</button><p>Only you can see this preview.</p></div>
        <Preview type={type} slug={row?.slug ?? work.slug} data={work.data} rows={rows} />
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void save("published"); }}>
      <h1 dir="auto">{type.single ? type.name : title(work.data) || (row ? row.slug : `New ${type.one}`)}</h1>
      {restored && dirty && <p className={styles.notice}>These are unsaved changes from last time. <button type="button" onClick={() => { setWork(stored); setRestored(false); }}>Discard them</button></p>}
      {errors.length > 0 && <div ref={alert} role="alert" tabIndex={-1} className={styles.errors}><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
      {type.id === "look" && <Contrast data={work.data} />}
      {(type.id === "header" || type.id === "footer") && <Live type={type.id} data={work.data} rows={rows} />}
      {type.id === "header" && addable.length > 0 && (
        <div className={styles.field}>
          <label htmlFor="add-page">Add one of your pages to the menu</label>
          <select id="add-page" value="" onChange={(e) => { const page = addable.find((p) => p.value === e.target.value); if (page) put("menu", [...inMenu, { label: page.label, href: hrefOf(page.value) }]); }}><option value="">Choose a page</option>{addable.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
        </div>
      )}
      {type.id === "hero" && <SceneEditor data={work.data} objects={tools.options("hotspot")} onChange={(scene) => put("scene", scene)} />}
      {type.id === "words" && <WordsEditor value={{ en: {}, ar: {}, ...(work.data.texts as Partial<Texts>) }} onChange={(lang, k, text) => setWork((w) => { const texts = { en: {}, ar: {}, ...(w.data.texts as Partial<Texts>) } as Texts; return { ...w, data: { ...w.data, texts: { ...texts, [lang]: { ...texts[lang], [k]: text } } } }; })} />}
      {type.id === "page" && row && <PartsEditor page={row.slug} value={work.data.parts} rows={rows} onChange={(parts) => put("parts", parts)} />}
      <Fields fields={type.fields} value={work.data} onChange={(update) => setWork((w) => ({ ...w, data: update(w.data) }))} tools={tools} />
      <Arabic type={type} data={work.data} onChange={(update) => setWork((w) => ({ ...w, data: update(w.data) }))} />
      {type.addressed && !builtIn && (
        <div className={styles.field}>
          <label htmlFor="address">Address</label>
          <p className={styles.help} id="address-help">{type.id === "page" && row ? "A page keeps its address, so its sections stay with it." : row ? "Changing it breaks links people already have." : "Leave it empty to make one from the title."}</p>
          <div className={styles.address}><span>{type.addressed}</span><input id="address" aria-describedby="address-help" dir="auto" disabled={type.id === "page" && !!row} value={work.slug} onChange={(e) => setWork((w) => ({ ...w, slug: e.target.value }))} /></div>
        </div>
      )}
      <div className={styles.bar}>
        <button className="btn" disabled={busy || (live && !dirty)}>{busy ? "Saving…" : live ? "Save changes" : "Publish"}</button>
        {!locked && <button type="button" className="btn quiet" disabled={busy || (!live && !!row && !dirty)} onClick={() => save("draft")}>{live ? "Unpublish" : "Save draft"}</button>}
        {canPreview(type) && <button type="button" className="btn quiet" onClick={() => { setPreview(true); scrollTo(0, 0); }}>Preview</button>}
        {row && !locked && <button type="button" className={styles.danger} disabled={busy} onClick={() => confirm.current?.showModal()}>Delete</button>}
      </div>
      <dialog ref={confirm} className={styles.dialog} aria-labelledby="sure">
        <h2 id="sure">Delete this {type.one}?</h2>
        <p>It disappears from the site and can’t be brought back. To hide it and keep it, unpublish it instead.</p>
        <div className={styles.tools}><button type="button" className="btn" disabled={busy} onClick={remove}>Delete {type.one}</button><button type="button" className="btn quiet" onClick={() => confirm.current?.close()}>Keep it</button></div>
      </dialog>
    </form>
  );
}
