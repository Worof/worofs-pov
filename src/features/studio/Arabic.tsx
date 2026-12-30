"use client";
import { useId } from "react";
import type { EntryType } from "@/cms/fields";
import shared from "@/i18n/arabic.json";
import type { Dictionary } from "@/i18n/translate";
import { writing } from "@/i18n/translate";
import { isArabic } from "@/lib/text";
import styles from "./studio.module.css";

type Json = Record<string, unknown>;
const READY: Dictionary = shared;
const own = (data: Json) => (data.ar ?? {}) as Dictionary;

/** What a visitor reads in this entry and may want in Arabic. Numbers and words already in Arabic need nothing. */
const pieces = (type: EntryType, data: Json) => writing(type.fields, data).filter(({ text }) => /[a-z]/i.test(text) && !(isArabic(text) && !/[a-z]{3}/i.test(text)));

/** Drops translations of sentences that are no longer there, so an entry doesn't carry old words around. */
export function tidy(type: EntryType, data: Json): Json {
  if (!data.ar) return data;
  const now = new Set(writing(type.fields, data).map((p) => p.text));
  return { ...data, ar: Object.fromEntries(Object.entries(own(data)).filter(([text, ar]) => now.has(text) && ar.trim())) };
}

/** The Arabic side of an entry: every English sentence with its translation under it. */
export function Arabic({ type, data, onChange }: { type: EntryType; data: Json; onChange(update: (now: Json) => Json): void }) {
  const id = useId();
  const list = pieces(type, data);
  if (type.oneLanguage || !list.length) return null;
  const missing = list.filter(({ text }) => !own(data)[text] && !READY[text]).length;
  return (
    <details className={styles.arabic}>
      <summary>In Arabic <small>{missing ? `${missing} to translate` : "all done"}</small></summary>
      <p className={styles.help}>What the Arabic site shows for each English sentence. Anything left empty appears in English there. When you change an English sentence, its Arabic starts again.</p>
      {list.map(({ text, field }, i) => {
        const long = text.length > 60;
        const value = own(data)[text] ?? READY[text] ?? "";
        const common = { id: `${id}-${i}`, dir: "rtl", lang: "ar", value, onChange: (e: { target: { value: string } }) => { const ar = e.target.value; onChange((now) => ({ ...now, ar: { ...own(now), [text]: ar } })); } } as const;
        return (
          <div key={text} className={styles.field} data-missing={!value || undefined}>
            <label htmlFor={common.id}><small>{field.label}</small> <span dir="auto">{text}</span></label>
            {long ? <textarea rows={Math.min(10, 2 + Math.ceil(text.length / 90))} {...common} /> : <input {...common} />}
          </div>
        );
      })}
    </details>
  );
}
