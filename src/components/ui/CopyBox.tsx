"use client";
import { useRef, useState } from "react";
import { isArabic } from "@/lib/text";
import styles from "./Markdown.module.css";

const WORDS = { ar: { copy: "انسخ", done: "اتنسخ!", select: "النص متحدد، انسخه" }, en: { copy: "Copy", done: "Copied!", select: "Selected, now copy it" } } as const;

/** Text the reader takes with them, such as a prompt. */
export function CopyBox({ text, arabic }: { text: string; arabic: boolean }) {
  const t = WORDS[arabic ? "ar" : "en"];
  const [said, setSaid] = useState<string>(t.copy);
  const box = useRef<HTMLPreElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid(t.done);
    } catch {
      // Some in-app browsers refuse. The text is selected instead.
      getSelection()?.selectAllChildren(box.current!);
      setSaid(t.select);
    }
    setTimeout(() => setSaid(t.copy), 2500);
  };
  return (
    <div className={styles.copy}>
      <button type="button" onClick={copy}><span aria-live="polite">{said}</span></button>
      <pre ref={box} tabIndex={0} dir={isArabic(text) ? "rtl" : "ltr"}>{text}</pre>
    </div>
  );
}
