"use client";
/* eslint-disable @next/next/no-img-element -- thumbnails */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "@/cms/env";
import type { Entry } from "@/cms/fields";
import { DESIGN_TYPES, TYPES, typeOf } from "@/cms/schema";
import type { Shot } from "@/domain/media";
import { hrefOf } from "@/domain/page";
import { Door } from "./Door";
import { EntryForm } from "./EntryForm";
import type { Tools } from "./fields";
import { prepareVideo } from "./video";
import { imageName, prepareImage } from "./image";
import { Messages } from "./Messages";
import { renumbered } from "./order";
import { useSortable } from "./sortable";
import { StudioError, type Access, type Row, type StudioStore } from "./store";
import styles from "./studio.module.css";
import { supabaseStore } from "./supabase-store";

const subscribe = (cb: () => void) => { addEventListener("hashchange", cb); return () => removeEventListener("hashchange", cb); };
/** Where you are lives in the address after #, so the back button and reload both work. */
const useHash = () => useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");

type Data = Record<string, unknown>;
const shelfOf = (d: Data, rows: readonly Row[]) => { const s = rows.find((r) => r.type === "shelf" && r.slug === d.shelf); return s ? String((s.data as Data).title) : ""; };
const nameOf = (r: Row) => { const d = r.data as Data; return String((r.type === "page" && d.menuLabel) || d.title || d.label || d.name || r.slug); };
const detailOf = (r: Row, rows: readonly Row[]) => { const d = r.data as Data; const page = r.type === "section" && rows.find((p) => p.type === "page" && p.slug === d.page); return page ? `On ${(page.data as Data).menuLabel || (page.data as Data).title}` : (r.type === "post" && shelfOf(d, rows)) || String((r.type === "page" && d.title) || d.kind || d.place || d.text || d.topic || ""); };
const pictureOf = (r: Row) => { const d = r.data as Data; return ((d.image ?? d.logo ?? (d.shots as Shot[] | undefined)?.[0] ?? (d.images as Shot[] | undefined)?.[0]) as Shot | undefined)?.src; };

export function Studio({ bundled }: { bundled: readonly Entry[] }) {
  const [store] = useState<StudioStore>(() => supabaseStore(SUPABASE_URL, SUPABASE_KEY));
  const [access, setAccess] = useState<Access | null>(null);
  const [rows, setRows] = useState<readonly Row[] | null>(null);
  const [error, setError] = useState("");
  const open = useCallback(async () => {
    try {
      setError("");
      const now = await store.access();
      if (now === "owner") {
        const found = await store.list();
        // The first visit moves everything the site already shows into the database.
        // Later, a new version of the site can bring a screen that has nothing saved yet.
        const missing = found.length ? bundled.filter((b) => TYPES.some((t) => t.id === b.type && t.single) && !found.some((r) => r.type === b.type)) : bundled;
        setRows(missing.length ? [...found, ...(await store.fill(missing).then((r) => { void store.publish(); return r; }))] : found);
      }
      setAccess(now);
    } catch (e) {
      setError(e instanceof StudioError ? e.message : "The studio didn’t open. Reload the page.");
    }
  }, [store, bundled]);
  useEffect(() => {
    const stop = store.onAccessChange(open);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the session only exists in the browser
    void open();
    return stop;
  }, [store, open]);

  if (error) return <div className={styles.door}><h1>The studio is closed</h1><p role="alert">{error}</p><button className="btn" onClick={open}>Try again</button></div>;
  if (!access) return <p className={styles.door} role="status">Opening the studio…</p>;
  if (access !== "owner" || !rows) return <Door mode={access === "owner" ? "signed-out" : access} store={store} onOpen={open} />;
  return <Desk store={store} rows={rows} setRows={setRows} />;
}

function Desk({ store, rows, setRows }: { store: StudioStore; rows: readonly Row[]; setRows(update: (rows: readonly Row[] | null) => readonly Row[]): void }) {
  const [typeId, editing, given] = useHash().split("/");
  const start = useMemo(() => (typeId === "section" && given ? { page: given } : undefined), [typeId, given]);
  const [unread, setUnread] = useState(0);
  useEffect(() => { store.messages().then((all) => setUnread(all.filter((m) => !m.read).length), () => {}); }, [store]);
  const inbox = typeId === "messages";
  const type = TYPES.find((t) => t.id === typeId) ?? typeOf("project");
  const mine = useMemo(() => rows.filter((r) => r.type === type.id).sort((a, b) => a.position - b.position || a.slug.localeCompare(b.slug)), [rows, type.id]);
  const row = type.single ? mine[0] : mine.find((r) => r.id === editing);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const main = useRef<HTMLElement>(null);
  const reordering = useRef(false);

  const tools = useMemo<Tools>(() => ({
    options: (id) => rows.filter((r) => r.type === id).sort((a, b) => a.position - b.position).map((r) => ({ value: r.slug, label: (id === "page" && String((r.data as Data).menuLabel || "")) || nameOf(r) })),
    upload: async (file) => { const { blob, width, height } = await prepareImage(file); return { src: await store.upload(blob, imageName(blob.type)), width, height }; },
    uploadFile: async (file) => {
      if (file.type !== "application/pdf") throw new StudioError("Choose a PDF file.");
      if (file.size > 50 * 1024 * 1024) throw new StudioError("This PDF is larger than 50 MB. Make it smaller and try again.");
      return { name: file.name, src: await store.upload(file, imageName(file.type)) };
    },
    uploadVideo: async (file) => {
      const { poster, width, height } = await prepareVideo(file);
      const src = await store.upload(file, imageName(file.type));
      return { title: "", src, poster: poster ? await store.upload(poster, imageName(poster.type)) : "", width, height };
    },
  }), [rows, store]);

  useEffect(() => { scrollTo(0, 0); }, [typeId, editing]);
  useEffect(() => {
    if (!note || note.bad) return;
    const t = setTimeout(() => setNote(null), 7000);
    return () => clearTimeout(t);
  }, [note]);

  const reorder = async (ids: readonly string[]) => {
    if (reordering.current) return;
    const changes = renumbered(mine, ids);
    if (!changes.length) return;
    reordering.current = true;
    const before = rows;
    const at = new Map(changes.map((c) => [c.id, c.position]));
    setRows((all) => (all ?? []).map((x) => ({ ...x, position: at.get(x.id) ?? x.position })));
    try {
      await store.move(changes);
      await store.publish();
    } catch (e) {
      setRows(() => before);
      setNote({ text: e instanceof StudioError ? e.message : "The order didn’t save. Try again.", bad: true });
    }
    reordering.current = false;
  };
  const sortable = useSortable(mine.map((r) => r.id), reorder);

  const download = () => {
    const copy = rows.map(({ type: t, slug, position, status, data }) => ({ type: t, slug, position, status, data }));
    const url = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 1)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "entries.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={styles.desk}>
      <nav className={styles.side} aria-label="Studio">
        <a href="#project" className={styles.home}>Studio</a>
        <ul><li><a href="#messages" aria-current={inbox ? "page" : undefined}>Messages{unread > 0 && <small>{unread} new</small>}</a></li></ul>
        {[["The design", DESIGN_TYPES], ["The content", TYPES.filter((t) => !t.design)]].map(([name, types]) => (
          <div key={name as string}>
            <h2>{name as string}</h2>
            <ul>{(types as typeof TYPES).map((t) => <li key={t.id}><a href={`#${t.id}`} aria-current={!inbox && t.id === type.id ? "page" : undefined}>{t.name}{!t.single && <small>{rows.filter((r) => r.type === t.id).length}</small>}</a></li>)}</ul>
          </div>
        ))}
        <div className={styles.foot}>
          <a href="/" target="_blank" rel="noreferrer">See the site</a>
          <button type="button" onClick={download}>Download a copy</button>
          <button type="button" onClick={() => store.signOut()}>Sign out</button>
        </div>
      </nav>
      <main ref={main} className={styles.main}>
        {note && <p role={note.bad ? "alert" : "status"} className={note.bad ? styles.errors : styles.toast}>{note.text}</p>}
        {inbox ? <Messages store={store} onUnread={setUnread} /> : editing || type.single ? (
          row || editing === "new" ? (
            <>
              {!type.single && <p className={styles.back}><a href={`#${type.id}`}>All {type.name.toLowerCase()}</a>{row?.status === "published" && type.addressed && <a href={type.id === "page" ? hrefOf(row.slug) : type.addressed + row.slug} target="_blank" rel="noreferrer">See it on the site</a>}</p>}
              <EntryForm
                key={`${type.id}/${row?.id ?? "new"}`} type={type} row={row} start={start} rows={rows} store={store} tools={tools}
                onSaving={() => setNote(null)}
                onSaved={(saved, text) => { setRows((all) => [...(all ?? []).filter((r) => r.id !== saved.id), saved]); setNote({ text }); if (location.hash.startsWith(`#${type.id}/new`)) location.replace(`#${type.id}/${saved.id}`); }}
                onRemoved={(gone) => { setRows((all) => (all ?? []).filter((r) => r.id !== gone.id)); setNote({ text: `${nameOf(gone)} is deleted.` }); location.replace(`#${type.id}`); }}
              />
            </>
          ) : <p>This {type.one} isn’t here any more. <a href={`#${type.id}`}>See all {type.name.toLowerCase()}</a></p>
        ) : (
          <>
            <header className={styles.top}><div><h1>{type.name}</h1><p>{type.about}</p></div>{!type.fixed && <a className="btn" href={`#${type.id}/new`}>New {type.one}</a>}</header>
            {mine.length === 0 && <p>Nothing here yet. Your first {type.one} starts with the button above.</p>}
            <ul className={styles.list}>
              {sortable.order.map((id) => {
                const r = mine.find((x) => x.id === id)!;
                const picture = pictureOf(r);
                const detail = detailOf(r, rows);
                return (
                  <li key={r.id} {...sortable.item(r.id)}>
                    {!type.fixed && mine.length > 1 && sortable.grip(r.id, nameOf(r))}
                    <a href={`#${type.id}/${r.id}`}>{picture ? <img src={picture} alt="" loading="lazy" /> : <span className={styles.blank} aria-hidden="true" />}<span><b dir="auto">{nameOf(r)}</b>{detail && <small dir="auto">{detail}</small>}</span>{r.status === "draft" && <em>Draft</em>}</a>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
