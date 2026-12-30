"use client";
/* eslint-disable @next/next/no-img-element -- small previews of files that may have been uploaded a second ago */
import { useId, useRef, useState } from "react";
import type { Field, Option } from "@/cms/fields";
import type { Clip, Paper, Shot } from "@/domain/media";
import { ORIGINAL } from "./Contrast";
import { pagesOf } from "./pdf";
import { useSortableList } from "./sortable";
import { StudioError, type Uploader, type VideoUploader } from "./store";
import styles from "./studio.module.css";

type Json = Record<string, unknown>;
export interface Tools {
  upload: Uploader;
  uploadVideo: VideoUploader;
  uploadFile(file: File): Promise<Paper>;
  options(type: string): readonly Option[];
}
/** A new value, or a function of the current one. Uploads use the function, so typing meanwhile is never overwritten. */
type Change<V> = (next: V | ((now: V) => V)) => void;
const apply = (next: unknown, now: unknown) => (typeof next === "function" ? next(now) : next);
interface Props<V = unknown> {
  value: V;
  onChange: Change<V>;
  tools: Tools;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);

/** Draws a form from a list of fields. */
export function Fields({ fields, value, onChange, tools }: { fields: readonly Field[]; value: Json; onChange(update: (now: Json) => Json): void; tools: Tools }) {
  return fields.map((f) => <Control key={f.name} field={f} value={value[f.name]} onChange={(v) => onChange((now) => ({ ...now, [f.name]: apply(v, now[f.name]) }))} tools={tools} />);
}

function Control({ field: f, value, onChange, tools }: Props & { field: Field }) {
  const id = useId();
  const help = f.help ? `${id}-help` : undefined;
  const common = { id, "aria-describedby": help, dir: "auto" } as const;
  const label = <>{f.label}{f.required && <i> required</i>}</>;
  const note = f.help && <p id={help} className={styles.help}>{f.help}</p>;
  const group = (children: React.ReactNode) => <fieldset className={styles.field}><legend>{label}</legend>{note}{children}</fieldset>;

  switch (f.kind) {
    case "toggle":
      return <div className={styles.field}><label className={styles.check}><input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />{f.label}</label>{note}</div>;
    case "image":
      return group(<ImageInput value={value as Shot | undefined} onChange={onChange as Change<Shot | undefined>} tools={tools} />);
    case "images":
      return group(<ImagesInput value={arr<Shot>(value)} onChange={onChange as Change<Shot[]>} tools={tools} />);
    case "file":
      return group(<FileInput value={value as Paper | undefined} onChange={onChange as Change<Paper | undefined>} tools={tools} />);
    case "videos":
      return group(<VideosInput value={arr<Clip>(value)} onChange={onChange as Change<Clip[]>} tools={tools} />);
    case "refs": {
      const chosen = arr<string>(value);
      const options = tools.options(f.to);
      return group(options.length ? <div className={styles.choices}>{options.map((o) => <label key={o.value} className={styles.check}><input type="checkbox" checked={chosen.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...chosen, o.value] : chosen.filter((x) => x !== o.value))} />{o.label}</label>)}</div> : <p className={styles.help}>There are none yet.</p>);
    }
    case "parts": case "scene": case "words":
      return null; // drawn by the entry’s own screen
    case "color":
      return <ColorInput id={id} label={f.label} original={ORIGINAL[f.name]} value={str(value)} onChange={onChange as Change<string>} />;
    case "items":
      return group(<ItemsInput field={f} value={arr<Json>(value)} onChange={onChange as Change<Json[]>} tools={tools} />);
  }

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {note}
      {f.kind === "text" && <input {...common} value={str(value)} onChange={(e) => onChange(e.target.value)} />}
      {f.kind === "url" && <input {...common} dir="ltr" inputMode="url" placeholder="https://" value={str(value)} onChange={(e) => onChange(e.target.value)} />}
      {f.kind === "number" && <input {...common} type="number" min={0} value={typeof value === "number" && value ? value : ""} onChange={(e) => onChange(Number(e.target.value))} />}
      {f.kind === "long" && <textarea {...common} rows={3} value={str(value)} onChange={(e) => onChange(e.target.value)} />}
      {f.kind === "lines" && <textarea {...common} rows={Math.min(12, Math.max(3, arr(value).length + 1))} value={arr<string>(value).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />}
      {f.kind === "select" && <select id={id} aria-describedby={help} value={str(value) || f.options[0]?.value} onChange={(e) => onChange(e.target.value)}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
      {f.kind === "ref" && <select id={id} aria-describedby={help} value={str(value)} onChange={(e) => onChange(e.target.value)}><option value="">{f.required ? "Choose one" : "None"}</option>{tools.options(f.to).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
      {f.kind === "markdown" && <MarkdownInput id={id} value={str(value)} onChange={onChange as Change<string>} tools={tools} />}
    </div>
  );
}

/** A list of small forms, such as menu links or the parts of a story. */
function ItemsInput({ field: f, value: items, onChange, tools }: Props<Json[]> & { field: Extract<Field, { kind: "items" }> }) {
  const { rows, item, grip, remove } = useSortableList(items, onChange as (next: Json[]) => void);
  const nameOf = (x: Json, i: number) => str(x.title) || str(x.label) || `${f.itemName} ${i + 1}`;
  return (
    <>
      {rows.map(({ key, index: i, value: x }) => (
        <div key={key} {...item(key)} className={styles.item} data-row={f.fields.every((x) => x.kind === "text" || x.kind === "url") || undefined}>
          {items.length > 1 && grip(key, nameOf(x, i))}
          <div>
            <Fields fields={f.fields} value={x} onChange={(update) => onChange((now) => arr<Json>(now).map((y, j) => (j === i ? update(y) : y)))} tools={tools} />
            <div className={styles.tools}><button type="button" onClick={() => remove(key)}>Remove {f.itemName}</button></div>
          </div>
        </div>
      ))}
      <button type="button" className={styles.add} onClick={() => onChange([...items, {}])}>Add a {f.itemName}</button>
    </>
  );
}

function ColorInput({ id, label, original, value, onChange }: { id: string; label: string; original?: string; value: string; onChange: Change<string> }) {
  return (
    <div className={styles.color}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="color" data-empty={!value || undefined} value={value || original || "#ffffff"} onChange={(e) => onChange(e.target.value)} />
      {value ? <><code>{value}</code><button type="button" className={styles.plain} onClick={() => onChange("")}>Back to the original<span className="sr">: {label}</span></button></> : <small>Original</small>}
    </div>
  );
}

function useUpload(upload: Uploader) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** A PDF among them is taken apart into its pages first. */
  const run = async (files: readonly File[]) => {
    setBusy(true);
    setError("");
    const done: Shot[] = [];
    try {
      for (const file of files) for (const page of file.type === "application/pdf" ? await pagesOf(file) : [{ file, alt: "" }]) done.push({ ...(await upload(page.file)), alt: page.alt });
    } catch (e) {
      setError(e instanceof StudioError ? e.message : "The image didn’t upload. Try again.");
    }
    setBusy(false);
    return done;
  };
  return { busy, error, run };
}

function Picker({ label, multiple, accept = "image/*", busy, onFiles }: { label: string; multiple?: boolean; accept?: string; busy: boolean; onFiles(files: File[]): void }) {
  const [over, setOver] = useState(false);
  const what = multiple ? "them" : "it";
  return (
    <label className={styles.picker} data-busy={busy || undefined} data-over={over || undefined} onDragEnter={() => setOver(true)} onDragLeave={() => setOver(false)} onDrop={() => setOver(false)}>
      <input type="file" accept={accept} multiple={multiple} disabled={busy} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) onFiles(files); }} />
      {busy ? "Uploading…" : <>{label} <small>or drop {what} here</small></>}
    </label>
  );
}

const Alt = ({ shot, onChange }: { shot: Shot; onChange(shot: Shot): void }) => <label className={styles.alt}>Describe the image<input dir="auto" value={shot.alt} placeholder="For people who can’t see it" onChange={(e) => onChange({ ...shot, alt: e.target.value })} /></label>;

function ImageInput({ value, onChange, tools }: Props<Shot | undefined>) {
  const { busy, error, run } = useUpload(tools.upload);
  return (
    <div className={styles.image}>
      {value?.src && <img src={value.src} alt="" />}
      <div>
        {value?.src && <Alt shot={value} onChange={onChange} />}
        <div className={styles.tools}>
          <Picker label={value?.src ? "Replace image" : "Upload an image"} busy={busy} onFiles={async (files) => { const [shot] = await run(files.slice(0, 1)); if (shot) onChange((now) => ({ ...shot, alt: now?.alt ?? "" })); }} />
          {value?.src && <button type="button" onClick={() => onChange(undefined)}>Remove</button>}
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </div>
    </div>
  );
}

/** Turns a picture or a video into a piece of its own, with a description and a button. */
function Caption<T extends Shot | Clip>({ of, onChange, named }: { of: T; onChange: (next: T) => void; named?: boolean }) {
  const row = (key: "title" | "text" | "href" | "label", label: string) => <label className={styles.alt}>{label}<input dir="auto" value={of[key] ?? ""} onChange={(e) => onChange({ ...of, [key]: e.target.value })} /></label>;
  return <details className={styles.alt}><summary>Description and link</summary>{named && row("title", "Name")}{row("text", "Description")}{row("href", "Link")}{row("label", "Words on the button")}</details>;
}

function ImagesInput({ value: shots, onChange, tools }: Props<Shot[]>) {
  const { busy, error, run } = useUpload(tools.upload);
  const set = (i: number, shot: Shot) => onChange(shots.map((s, j) => (j === i ? shot : s)));
  const { rows, item, grip, move, remove } = useSortableList(shots, onChange as (next: Shot[]) => void);
  return (
    <>
      {rows.map(({ key, index: i, value: s }) => (
        <div key={key} {...item(key)} className={styles.image} data-many={shots.length > 1 || undefined}>
          {shots.length > 1 && grip(key, s.title || s.alt || `image ${i + 1}`)}
          <img src={s.src} alt="" draggable={false} />
          <div>
            <Alt shot={s} onChange={(x) => set(i, x)} />
            <Caption of={s} named onChange={(x) => set(i, x)} />
            <div className={styles.tools}>
              {i > 0 && <button type="button" onClick={() => move(i, 0)}>Make first</button>}
              <button type="button" onClick={() => remove(key)}>Remove</button>
            </div>
          </div>
        </div>
      ))}
      <Picker label="Upload images or a PDF" accept="image/*,application/pdf" multiple busy={busy} onFiles={async (files) => { const done = await run(files); if (done.length) onChange((now) => [...arr<Shot>(now), ...done]); }} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </>
  );
}

function FileInput({ value, onChange, tools }: Props<Paper | undefined>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const add = async ([file]: File[]) => {
    setBusy(true);
    setError("");
    try {
      const paper = await tools.uploadFile(file!);
      onChange(() => paper);
    } catch (e) {
      setError(e instanceof StudioError ? e.message : "The file didn’t upload. Try again.");
    }
    setBusy(false);
  };
  return (
    <>
      {value?.src && <p><a href={value.src} target="_blank" rel="noreferrer" dir="auto">{value.name || "Open the file"}</a></p>}
      <div className={styles.tools}><Picker label={value?.src ? "Replace the PDF" : "Upload a PDF"} accept="application/pdf" busy={busy} onFiles={add} />{value?.src && <button type="button" onClick={() => onChange(undefined)}>Remove</button>}</div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </>
  );
}

function VideosInput({ value: clips, onChange, tools }: Props<Clip[]>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const add = async ([file]: File[]) => {
    setBusy(true);
    setError("");
    try {
      const clip = await tools.uploadVideo(file!);
      onChange((now) => [...arr<Clip>(now), clip]);
    } catch (e) {
      setError(e instanceof StudioError ? e.message : "The video didn’t upload. Try again.");
    }
    setBusy(false);
  };
  const { rows, item, grip, remove } = useSortableList(clips, onChange as (next: Clip[]) => void);
  return (
    <>
      {rows.map(({ key, index: i, value: c }) => (
        <div key={key} {...item(key)} className={styles.image} data-many={clips.length > 1 || undefined}>
          {clips.length > 1 && grip(key, c.title || `video ${i + 1}`)}
          {c.poster ? <img src={c.poster} alt="" /> : <span />}
          <div>
            <label className={styles.alt}>Name of the video<input dir="auto" value={c.title} onChange={(e) => onChange(clips.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label>
            <Caption of={c} onChange={(next) => onChange(clips.map((x, j) => (j === i ? next : x)))} />
            <div className={styles.tools}><button type="button" onClick={() => remove(key)}>Remove</button></div>
          </div>
        </div>
      ))}
      <Picker label="Upload a video" accept="video/mp4,video/webm,video/quicktime" busy={busy} onFiles={add} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </>
  );
}

const MARKS: readonly [label: string, before: string, after: string, sample: string][] = [
  ["Bold", "**", "**", "bold"], ["Heading", "\n\n## ", "\n\n", "Heading"], ["List", "\n\n- ", "\n- \n\n", "First point"], ["Quote", "\n\n> ", "\n\n", "A line worth stopping at"], ["Link", "[", "](https://)", "text"], ["Steps", "\n\n:::flow\n", "\nSecond\nThird\n:::\n\n", "First"], ["Text to copy", "\n\n```\n", "\n```\n\n", "A prompt, for example"],
];

function MarkdownInput({ id, value, onChange, tools }: Props<string> & { id: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const { busy, error, run } = useUpload(tools.upload);
  const insert = (before: string, after: string, sample: string) => {
    const el = area.current!;
    const { selectionStart: a, selectionEnd: b, value: now } = el;
    const inner = now.slice(a, b) || sample;
    onChange(now.slice(0, a) + before + inner + after + now.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + inner.length); });
  };
  return (
    <div className={styles.markdown}>
      <div className={styles.tools}>
        {MARKS.map(([label, before, after, sample]) => <button key={label} type="button" onClick={() => insert(before, after, sample)}>{label}</button>)}
        <Picker label="Image" busy={busy} onFiles={async (files) => { const [shot] = await run(files.slice(0, 1)); if (shot) insert("\n\n![", `](${shot.src})\n\n`, "Describe the image"); }} />
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <textarea id={id} ref={area} dir="auto" rows={Math.min(30, Math.max(8, value.split("\n").length + 2))} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
