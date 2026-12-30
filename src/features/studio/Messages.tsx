"use client";
import { useEffect, useState } from "react";
import { StudioError, type Message, type StudioStore } from "./store";
import styles from "./studio.module.css";

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

/** What people wrote in the pop-up on the site. The same messages arrive by email once Brevo is connected. */
export function Messages({ store, onUnread }: { store: StudioStore; onUnread(count: number): void }) {
  const [all, setAll] = useState<readonly Message[] | null>(null);
  const [says, setSays] = useState("");
  const [error, setError] = useState("");
  const [asking, setAsking] = useState("");
  const show = (next: readonly Message[]) => { setAll(next); onUnread(next.filter((m) => !m.read).length); };
  const run = async (work: () => Promise<void>) => { setError(""); try { await work(); } catch (e) { setError(e instanceof StudioError ? e.message : "It didn’t work. Try again."); } };
  useEffect(() => {
    let here = true;
    store.messages().then((m) => { if (here) { setAll(m); onUnread(m.filter((x) => !x.read).length); } }, () => { if (here) setError("The messages didn’t load. Reload the page."); });
    return () => { here = false; };
  }, [store, onUnread]);

  return (
    <>
      <header className={styles.top}><div><h1>Messages</h1><p>What people send from “Write to me”. Only you can read them.</p></div><button type="button" className="btn quiet" onClick={async () => { setSays("Sending…"); setSays(await store.testEmail()); }}>Send me a test email</button></header>
      {says && <p role="status" className={styles.notice}>{says}</p>}
      {error && <p role="alert" className={styles.errors}>{error}</p>}
      {all?.length === 0 && <p>No messages yet.</p>}
      <ul className={styles.inbox}>
        {all?.map((m) => (
          <li key={m.id} data-new={!m.read || undefined}>
            <header><b dir="auto">{m.name}</b><a href={`mailto:${m.email}`}>{m.email}</a><time dateTime={m.created_at}>{when.format(new Date(m.created_at))}</time></header>
            {m.about && <p className={styles.help} dir="auto">About: {m.about}</p>}
            <p dir="auto">{m.message}</p>
            <div className={styles.tools}>
              <a className={styles.add} href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.about || "your message"}`)}`}>Reply</a>
              <button type="button" onClick={() => run(async () => { await store.markRead(m.id, !m.read); show(all.map((x) => (x.id === m.id ? { ...x, read: !m.read } : x))); })}>{m.read ? "Mark as new" : "Mark as read"}</button>
              {asking === m.id ? <button type="button" onClick={() => run(async () => { await store.removeMessage(m.id); show(all.filter((x) => x.id !== m.id)); })}>Yes, delete it</button> : <button type="button" onClick={() => setAsking(m.id)}>Delete</button>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
