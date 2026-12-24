"use client";
import { useEffect, useState } from "react";
import { toCsv, type Subscriber } from "@/domain/subscriber";
import { StudioError, type StudioStore } from "./store";
import styles from "./studio.module.css";

/** Everyone who asked for the newsletter, newest first. */
export function Subscribers({ store }: { store: StudioStore }) {
  const [people, setPeople] = useState<readonly Subscriber[] | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [error, setError] = useState("");
  const fail = (e: unknown) => setError(e instanceof StudioError ? e.message : "That didn’t work. Try again.");
  useEffect(() => { store.subscribers().then(setPeople).catch(fail); }, [store]);

  const download = () => {
    const url = URL.createObjectURL(new Blob(["\ufeff" + toCsv(people ?? [])], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "subscribers.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const remove = async (id: string) => {
    try {
      await store.removeSubscriber(id);
      setPeople((all) => (all ?? []).filter((p) => p.id !== id));
    } catch (e) {
      fail(e);
    }
  };

  return (
    <>
      <header className={styles.top}><div><h1>Subscribers</h1><p>People who asked for your newsletter. Only you can see this list.</p></div>{!!people?.length && <button className="btn" onClick={download}>Download list</button>}</header>
      {error && <p role="alert" className={styles.errors}>{error}</p>}
      {!people && !error && <p role="status">Loading…</p>}
      {people?.length === 0 && <p>Nobody yet. The form is on your home page, your blog and under every post.</p>}
      {!!people?.length && <p className={styles.help}>{people.length === 1 ? "1 person" : `${people.length} people`}</p>}
      <ul className={styles.people}>
        {people?.map((p) => (
          <li key={p.id}>
            <span><b>{p.email}</b><small>{new Date(p.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}{p.page && ` from ${p.page}`}</small></span>
            <span className={styles.tools}>{sure === p.id ? <><button type="button" onClick={() => remove(p.id)}>Yes, remove</button><button type="button" onClick={() => setSure(null)}>Keep</button></> : <button type="button" aria-label={`Remove ${p.email}`} onClick={() => setSure(p.id)}>Remove</button>}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
