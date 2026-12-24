"use client";
import { useDeferredValue, useRef, useState } from "react";
import { site } from "@/content/site";
import type { NewsletterDraft } from "@/domain/newsletter";
import { escapeHtml, forEveryone } from "@/features/newsletter/email";
import { Letter } from "@/features/newsletter/Letter";
import type { Tools } from "../fields";
import shared from "../studio.module.css";
import { wordsOf } from "./NewsletterDesk";
import styles from "./newsletter.module.css";

/** Why a file can't become an issue, or nothing. */
export function fileProblem(file: File): string {
  if (!/\.html?$/i.test(file.name) && file.type !== "text/html") return `${file.name} isn’t an HTML file. Choose one that ends in .html.`;
  return file.size > 390_000 ? "This file is larger than 390 KB, which mail apps cut short. Pictures inside the code are usually why: put them online and link to them." : "";
}

/** HTML code for an issue, with the result right under it. A file can also be dropped on the code. */
export function HtmlInput({ draft, onChange, tools, onFile }: { draft: NewsletterDraft; onChange(body: string | ((now: string) => string)): void; tools: Tools; onFile(file: File): Promise<void> }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shown = useDeferredValue(draft);

  const insert = (code: string) => {
    const at = area.current?.selectionStart ?? draft.body.length;
    onChange((now) => now.slice(0, at) + code + now.slice(at));
  };
  const picture = async (file: File) => {
    setBusy(true); setError("");
    try {
      const { src } = await tools.upload(file);
      insert(`<img src="${escapeHtml(src)}" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto">`);
    } catch (e) {
      setError(wordsOf(e));
    }
    setBusy(false);
  };

  return (
    <div className={`${shared.field} ${styles.code}`}>
      <label htmlFor="html">HTML code</label>
      <p className={shared.help} id="html-help">Paste a complete email, or drop an .html file here. {"{{ unsubscribe }}, {{ mirror }} and {{ name|friend }}"} are filled in for each reader, and an unsubscribe link is added if yours has none.</p>
      <div className={shared.tools}>
        <button type="button" onClick={() => insert("{{ name|friend }}")}>Reader’s name</button>
        <button type="button" onClick={() => insert('<a href="{{ unsubscribe }}">Unsubscribe</a>')}>Unsubscribe link</button>
        <label className={shared.picker} data-busy={busy || undefined}><input type="file" accept="image/*" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void picture(file); }} />{busy ? "Uploading…" : "Image"}</label>
      </div>
      {error && <p role="alert" className={shared.error}>{error}</p>}
      <textarea
        id="html" ref={area} aria-describedby="html-help" dir="ltr" rows={18} spellCheck={false} autoCapitalize="off" autoCorrect="off" value={draft.body} data-over={over || undefined}
        onChange={(e) => onChange(e.target.value)}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { const file = e.dataTransfer.files[0]; setOver(false); if (file) { e.preventDefault(); void onFile(file); } }}
      />
      {shown.body.trim() && <><h2>Preview</h2><div className={styles.frame}><Letter title="Preview of the HTML" html={forEveryone(shown, site.url)} /></div></>}
    </div>
  );
}
