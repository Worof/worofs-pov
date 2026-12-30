"use client";
import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { useLang, useWords } from "@/i18n/context";
import { play } from "@/features/sound/sound";
import styles from "./Write.module.css";

const OPEN = "write-to-worof";

/** Opens the message pop-up. Without scripts it is an ordinary email link. */
export function Write({ email, about = "", subject, className, children }: { email: string; about?: string; subject?: string; className?: string; children: React.ReactNode }) {
  return (
    <a
      className={className} aria-haspopup="dialog" data-sound="none"
      href={`mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); dispatchEvent(new CustomEvent(OPEN, { detail: about })); }}
    >{children}</a>
  );
}

type State = "writing" | "sending" | "sent" | "failed";

/** The pop-up itself. There is one on every page, waiting for a Write button. */
export function WriteDialog({ email }: { email: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const t = useWords();
  const lang = useLang();
  const [about, setAbout] = useState("");
  const [state, setState] = useState<State>("writing");

  useEffect(() => {
    const open = (e: Event) => {
      setAbout((e as CustomEvent<string>).detail);
      setState((s) => (s === "sending" ? s : "writing"));
      if (!dialog.current?.open) dialog.current?.showModal();
      play("open");
    };
    addEventListener(OPEN, open);
    return () => removeEventListener(OPEN, open);
  }, []);

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setState("sending");
    const res = await fetch("/api/message", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), about }) }).catch(() => null);
    if (res?.ok) form.reset();
    setState(res?.ok ? "sent" : "failed");
    play(res?.ok ? "win" : "back");
  };

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="write-title" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className={styles.box}>
        <header><PixelIcon name="letter" /><h2 id="write-title">{state === "sent" ? t.sentTitle : t.writeToMe}</h2><button type="button" className={styles.close} aria-label={t.close} data-sound="back" onClick={() => dialog.current?.close()}><svg viewBox="0 0 9 9" aria-hidden="true" shapeRendering="crispEdges"><path d="M0 0h2v1h1v1h1v1h1v-1h1v-1h1v-1h2v2h-1v1h-1v1h-1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1z" /></svg></button></header>
        <div role="status">{state === "sent" && <p>{t.sentText}</p>}</div>
        {state === "sent" ? <button type="button" className="btn" onClick={() => dialog.current?.close()}>{t.close}</button> : (
          <form onSubmit={send}>
            <p>{about ? <>{t.subject("")} <b>{about}</b></> : t.writeText}</p>
            <label>{t.yourName}<input name="name" required maxLength={120} autoComplete="name" dir="auto" /></label>
            <label>{t.yourEmail}<input name="email" type="email" required maxLength={254} autoComplete="email" dir="ltr" data-lang={lang} /></label>
            <label>{t.yourMessage}<textarea name="message" required maxLength={5000} rows={5} dir="auto" /></label>
            <label className={styles.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
            {state === "failed" && <p role="alert" className={styles.failed}>{t.sendFailed} <a href={`mailto:${email}`} dir="ltr">{email}</a></p>}
            <div className={styles.end}><button className="btn" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button><small>{t.writePromise}</small></div>
          </form>
        )}
      </div>
    </dialog>
  );
}
