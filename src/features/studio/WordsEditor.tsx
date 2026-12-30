"use client";
import { useId, useState } from "react";
import { FORM_NAMES, TEXT, TEXT_GROUPS, type Rewrites } from "@/i18n/text";
import type { Lang } from "@/i18n/lang";
import styles from "./studio.module.css";

export type Texts = Record<Lang, Rewrites>;
const formOf = (key: string) => FORM_NAMES[key.split(".")[1] ?? ""];
/** Parts such as {n} that the site fills in, and that a rewrite must keep. */
const slots = (text: string) => text.match(/\{\w+\}/g) ?? [];

/** Every small text of the site, English beside Arabic. An empty box shows the original in grey. */
export function WordsEditor({ value, onChange }: { value: Texts; onChange(lang: Lang, key: string, text: string): void }) {
  const id = useId();
  const [find, setFind] = useState("");
  const wanted = find.trim().toLowerCase();
  const now = (lang: Lang, key: string) => value[lang]?.[key] ?? "";
  const matches = (keys: { en: string[]; ar: string[] }) => !wanted || (["en", "ar"] as const).some((l) => keys[l].some((k) => `${TEXT[l][k]} ${now(l, k)}`.toLowerCase().includes(wanted)));
  const groups = TEXT_GROUPS.map((g) => ({ ...g, rows: g.rows.filter(matches) })).filter((g) => g.rows.length);

  const box = (lang: Lang, key: string) => {
    const usual = TEXT[lang][key]!, text = now(lang, key), form = formOf(key);
    const lost = text.trim() ? slots(usual).filter((s) => !text.includes(s) && !(form && form !== FORM_NAMES.many)) : [];
    const common = { id: `${id}-${lang}-${key}`, dir: lang === "ar" ? "rtl" : "ltr", lang, placeholder: usual, value: text, onChange: (e: { target: { value: string } }) => onChange(lang, key, e.target.value) } as const;
    return (
      <div key={lang + key}>
        <label htmlFor={common.id}><span className="sr">{usual}, </span>{lang === "en" ? "English" : "Arabic"}{form && ` ${form}`}</label>
        {usual.length > 60 ? <textarea rows={3} {...common} /> : <input {...common} />}
        {lost.length > 0 && <p className={styles.error}>Keep {lost.join(" and ")}: the site puts a number or a name there.</p>}
      </div>
    );
  };

  return (
    <>
      <div className={styles.field}><label htmlFor={`${id}-find`}>Find a text</label><p className={styles.help}>Type any words you see on the site, in English or Arabic. Empty boxes keep the original, shown in grey.</p><input id={`${id}-find`} type="search" dir="auto" value={find} onChange={(e) => setFind(e.target.value)} /></div>
      {groups.length === 0 && <p>No small text has these words. Titles and paragraphs are under their own page or project.</p>}
      {groups.map((g) => (
        <details key={g.name} className={styles.words} open={!!wanted || undefined}>
          <summary>{g.name} <small>{g.rows.length}</small></summary>
          {g.rows.map((r) => <div key={r.id} className={styles.pair}><div>{r.en.map((k) => box("en", k))}</div><div>{r.ar.map((k) => box("ar", k))}</div></div>)}
        </details>
      ))}
    </>
  );
}
