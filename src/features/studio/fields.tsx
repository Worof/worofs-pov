"use client";
/* eslint-disable @next/next/no-img-element -- small previews of files that may have been uploaded a second ago */
import { useId, useRef, useState } from "react";
import type { Field, Option } from "@/cms/fields";
import type { Clip, Paper, Shot } from "@/domain/media";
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
    case "items": {
      const items = arr<Json>(value);
      const swap = (i: number, j: number) => onChange(items.map((x, k) => (k === i ? items[j]! : k === j ? items[i]! : x)));
      return group(<>
        {items.map((item, i) => (
          <div key={i} className={styles.item}>
            <Fields fields={f.fields} value={item} onChange={(update) => onChange((now: unknown) => arr<Json>(now).map((x, j) => (j === i ? update(x) : x)))} tools={tools} />
            <div className={styles.tools}>
              <button type="button" disabled={!i} onClick={() => swap(i, i - 1)}>Move up</button>
              <button type="button" disabled={i === items.length - 1} onClick={() => swap(i, i + 1)}>Move down</button>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove {f.itemName}</button>
            </div>
          </div>
        ))}
        <button type="button" className={styles.add} onClick={() => onChange([...items, {}])}>Add a {f.itemName}</button>
      </>);
    }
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

function useUpload(upload: Uploader) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (files: readonly File[]) => {
    setBusy(true);
    setError("");
    const done: Shot[] = [];
    try {
      for (const file of files) done.push({ ...(await upload(file)), alt: "" });
    } catch (e) {
      setError(e instanceof StudioError ? e.message : "The image didn’t upload. Try again.");
    }
    setBusy(false);
    return done;
  };
  return { busy, error, run };
}

function Picker({ label, multiple, accept = "image/*", busy, onFiles }: { label: string; multiple?: boolean; accept?: string; busy: boolean; onFiles(files: File[]): void }) {
  return (
    <label className={styles.picker} data-busy={busy || undefined}>
      <input type="file" accept={accept} multiple={multiple} disabled={busy} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) onFiles(files); }} />
      {busy ? "Uploading…" : label}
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
  return (
    <>
      {shots.map((s, i) => (
        <div key={s.src + i} className={styles.image}>
          <img src={s.src} alt="" />
          <div>
            <Alt shot={s} onChange={(x) => set(i, x)} />
            <Caption of={s} named onChange={(x) => set(i, x)} />
            <div className={styles.tools}>
              {i > 0 && <button type="button" onClick={() => onChange([s, ...shots.filter((_, j) => j !== i)])}>Make first</button>}
              <button type="button" onClick={() => onChange(shots.filter((_, j) => j !== i))}>Remove</button>
            </div>
          </div>
        </div>
      ))}
      <Picker label="Upload images" multiple busy={busy} onFiles={async (files) => { const done = await run(files); if (done.length) onChange((now) => [...arr<Shot>(now), ...done]); }} />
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
  return (
    <>
      {clips.map((c, i) => (
        <div key={c.src} className={styles.image}>
          {c.poster ? <img src={c.poster} alt="" /> : <span />}
          <div>
            <label className={styles.alt}>Name of the video<input dir="auto" value={c.title} onChange={(e) => onChange(clips.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label>
            <Caption of={c} onChange={(next) => onChange(clips.map((x, j) => (j === i ? next : x)))} />
            <div className={styles.tools}><button type="button" onClick={() => onChange(clips.filter((_, j) => j !== i))}>Remove</button></div>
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
