"use client";
import { useState } from "react";
import type { Draft } from "@/domain/assistant";
import { play } from "@/features/sound/sound";
import { useWords } from "@/i18n/context";
import styles from "./assistant.module.css";

/** An email the assistant prepared. The visitor can change every word, and only their press on Send sends it. */
export function EmailCard({ draft, sent, email, onChange, onSent }: { draft: Draft; sent: boolean; email: string; onChange(draft: Draft): void; onSent(): void }) {
  const t = useWords();
  const [state, setState] = useState<"writing" | "sending" | "failed">("writing");
  const put = (name: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...draft, [name]: e.target.value });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    const res = await fetch("/api/message", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(draft) }).catch(() => null);
    play(res?.ok ? "win" : "back");
    if (res?.ok) onSent();
    else setState("failed");
  };

  if (sent) return <div className={styles.card} role="status"><h3>{t.sentTitle}</h3><p>{t.sentText}</p></div>;
  return (
    <form className={styles.card} onSubmit={send} aria-label={t.draftTitle}>
      <h3>{t.draftTitle}</h3>
      <p>{t.draftText}</p>
      <label>{t.yourName}<input required maxLength={120} autoComplete="name" dir="auto" value={draft.name} onChange={put("name")} /></label>
      <label>{t.yourEmail}<input type="email" required maxLength={254} autoComplete="email" dir="ltr" value={draft.email} onChange={put("email")} /></label>
      <label>{t.draftAbout}<input maxLength={200} dir="auto" value={draft.about} onChange={put("about")} /></label>
      <label>{t.yourMessage}<textarea required maxLength={5000} rows={5} dir="auto" value={draft.message} onChange={put("message")} /></label>
      {state === "failed" && <p role="alert" className={styles.failed}>{t.sendFailed} <a href={`mailto:${email}`} dir="ltr">{email}</a></p>}
      <button className="btn" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
    </form>
  );
}
