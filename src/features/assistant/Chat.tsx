"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Markdown } from "@/components/ui/Markdown";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { LONGEST_QUESTION } from "@/domain/assistant";
import { Write } from "@/features/contact/Write";
import { play } from "@/features/sound/sound";
import { dirOf } from "@/i18n/lang";
import { useLang, useWords } from "@/i18n/context";
import { mostly } from "@/lib/text";
import type { AssistantProps } from "./Assistant";
import { EmailCard } from "./EmailCard";
import styles from "./assistant.module.css";
import { ask, keep, recall, type Shown } from "./talk";

const small = () => matchMedia("(max-width: 640px), (max-height: 520px)").matches;

export function Chat({ me, email, booking, thinks, onClose }: AssistantProps & { onClose(): void }) {
  const t = useWords();
  const lang = useLang();
  const box = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const asking = useRef<AbortController | null>(null);
  const [turns, setTurns] = useState<Shown[]>(recall);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<"" | "failed" | "too many">("");

  // On a phone it fills the screen and holds the focus; on a wide screen the page beside it stays in use.
  useEffect(() => {
    const el = box.current!;
    void fetch("/api/assistant").catch(() => {});
    if (small()) el.showModal(); else el.show();
    if (matchMedia("(pointer: fine)").matches) field.current?.focus(); else el.focus();
    // The keyboard of a phone covers the page without telling it, so the window follows the part that is still visible.
    const view = window.visualViewport;
    const fit = () => { if (view) { el.style.setProperty("--seen", `${view.height}px`); el.style.setProperty("--from", `${view.offsetTop}px`); } };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => { view?.removeEventListener("resize", fit); view?.removeEventListener("scroll", fit); asking.current?.abort(); };
  }, []);
  useEffect(() => { if (!busy) keep(turns); }, [turns, busy]);

  // A new question goes to the top of what is visible, so its answer is read from the start.
  const count = turns.length;
  useLayoutEffect(() => {
    const el = log.current!, last = [...el.querySelectorAll<HTMLElement>("[data-from=visitor]")].at(-1);
    el.scrollTop = last ? last.offsetTop - 12 : 0;
  }, [count]);

  const send = useCallback(async (question: string) => {
    const said = question.trim();
    if (!said || asking.current) return;
    const stop = asking.current = new AbortController();
    const so: Shown[] = [...turns, { from: "visitor", text: said }];
    setText(""); setTrouble(""); setBusy(true); setTurns(so);
    let answer: Shown = { from: "assistant", text: "" };
    const how = await ask(so, lang, (piece) => {
      if ("text" in piece) answer = { ...answer, text: answer.text + piece.text };
      else if ("draft" in piece) answer = { ...answer, draft: piece.draft };
      else answer = { ...answer, call: true };
      setTurns([...so, answer]);
    }, stop.signal);
    if (stop.signal.aborted) return;
    asking.current = null;
    setBusy(false);
    if (how === "ok") return play("arrive");
    // The question goes back into the box, so nothing has to be typed twice.
    setTurns(so.slice(0, -1)); setText(said); setTrouble(how); play("back");
  }, [turns, lang]);

  const change = (at: number, next: Partial<Shown>) => setTurns((all) => all.map((x, i) => (i === at ? { ...x, ...next } : x)));
  const restart = () => { asking.current?.abort(); asking.current = null; setBusy(false); setTrouble(""); setTurns([]); field.current?.focus(); };
  /** Links to other sites open beside this one. A link inside the site shows its page, so on a phone the chat makes room. */
  const follow = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest("a");
    if (!a) return;
    if (a.origin !== location.origin) { if (a.protocol.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; } } else if (small()) onClose();
  };

  return (
    <dialog ref={box} className={styles.chat} tabIndex={-1} aria-labelledby="assistant-name" onCancel={(e) => { e.preventDefault(); onClose(); }} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } }}>
      <header>
        <PixelIcon name="assistant" />
        <h2 id="assistant-name">{me.name}</h2>
        {turns.length > 0 && <button type="button" className={styles.again} onClick={restart}>{t.askNew}</button>}
        <button type="button" className={styles.close} aria-label={t.close} data-sound="none" onClick={onClose}><svg viewBox="0 0 9 9" aria-hidden="true" shapeRendering="crispEdges"><path d="M0 0h2v1h1v1h1v1h1v-1h1v-1h1v-1h2v2h-1v1h-1v1h-1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1z" /></svg></button>
      </header>
      <div ref={log} className={styles.log} role="log" aria-busy={busy} onClickCapture={follow} tabIndex={0} aria-label={me.name}>
        <div className={styles.said}><Markdown text={me.greeting} /></div>
        {turns.length === 0 && me.questions.length > 0 && <ul className={styles.questions}>{me.questions.map((q) => <li key={q}><button type="button" onClick={() => send(q)}>{q}</button></li>)}</ul>}
        {turns.map((turn, i) => turn.from === "visitor" ? <p key={i} className={styles.asked} data-from="visitor" dir={dirOf(mostly(turn.text))}><span className="sr">{t.askYou}: </span>{turn.text}</p> : (
          <div key={i} className={styles.answer} data-from="assistant">
            {turn.text && <div className={styles.said} dir={dirOf(mostly(turn.text))} lang={mostly(turn.text)}><Markdown text={turn.text} /></div>}
            {turn.draft && <EmailCard draft={turn.draft} sent={Boolean(turn.sent)} email={email} onChange={(draft) => change(i, { draft })} onSent={() => change(i, { sent: true })} />}
            {turn.call && booking && <a className="btn quiet" href={booking} target="_blank" rel="noopener">{t.book}</a>}
          </div>
        ))}
        {busy && turns.at(-1)?.from === "visitor" && <p className={styles.thinking}>{t.askThinking}</p>}
        {/* Room for the last question to reach the top. */}
        {turns.length > 0 && <i className={styles.room} aria-hidden="true" />}
      </div>
      <form className={styles.ask} onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        {trouble && <p role="alert" className={styles.failed}>{trouble === "failed" ? t.askFailed : t.askTooMany}</p>}
        <div>
          <textarea
            ref={field} rows={1} dir="auto" value={text} maxLength={LONGEST_QUESTION} aria-label={t.askPlaceholder} placeholder={t.askPlaceholder} enterKeyHint="send"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }}
          />
          <button className="btn" disabled={busy}>{t.askSend}</button>
        </div>
        <p className={styles.small}>{t.askSmall} {thinks && t.askGoogle} <Write email={email}>{t.writeToMe}</Write></p>
      </form>
    </dialog>
  );
}
