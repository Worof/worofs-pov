"use client";
import { useMemo, useState } from "react";
import { readContacts, readEmail, readTags, toCsv, type Subscriber } from "@/domain/subscriber";
import shared from "../studio.module.css";
import { count, day, downloadCsv } from "./download";
import { wordsOf, type Say } from "./NewsletterDesk";
import type { ContactResults, NewsletterStore } from "./newsletter-store";
import styles from "./newsletter.module.css";

type Show = "active" | "unsubscribed" | "all";
interface Props {
  store: NewsletterStore;
  people: readonly Subscriber[];
  habits: readonly ContactResults[];
  setPeople(update: (all: readonly Subscriber[]) => readonly Subscriber[]): void;
  reload(): Promise<void>;
  say: Say;
}

export function Contacts({ store, people, habits, setPeople, reload, say }: Props) {
  const [adding, setAdding] = useState(false);
  const [find, setFind] = useState("");
  const [show, setShow] = useState<Show>("active");
  const [open, setOpen] = useState("");
  const read = useMemo(() => new Map(habits.map((h) => [h.subscriber_id, h])), [habits]);
  const words = find.trim().toLowerCase();
  const shown = people.filter((p) => (show === "all" || p.status === show) && (!words || p.email.includes(words) || p.name.toLowerCase().includes(words) || p.tags.some((t) => t.includes(words))));
  const many = (s: Subscriber["status"]) => people.filter((p) => p.status === s).length;
  const act = async (work: () => Promise<void>, after: (all: readonly Subscriber[]) => readonly Subscriber[], done: string) => {
    try { await work(); setPeople(after); setOpen(""); say({ text: done }); } catch (e) { say({ text: wordsOf(e), bad: true }); }
  };

  return (
    <>
      <header className={shared.top}>
        <div><h1>Contacts</h1><p>Everyone who gets your newsletter. Only you can see this list.</p></div>
        <div className={styles.actions}><button type="button" className="btn" aria-expanded={adding} onClick={() => setAdding(!adding)}>Add or import</button>{people.length > 0 && <button type="button" className="btn quiet" onClick={() => downloadCsv("contacts.csv", toCsv(shown))}>Export {shown.length === people.length ? "all" : shown.length}</button>}</div>
      </header>
      {adding && <AddContacts store={store} people={people} onDone={async (note) => { setAdding(false); await reload(); say({ text: note }); }} onCancel={() => setAdding(false)} />}
      {people.length === 0 && !adding && <p className={styles.empty}>Nobody yet. Import the list you have in Brevo, or wait for sign-ups from your site.</p>}
      {people.length > 0 && (
        <>
          <div className={styles.search}>
            <label>Search<input type="search" value={find} placeholder="Name, email or tag" onChange={(e) => setFind(e.target.value)} /></label>
            <label>Show<select value={show} onChange={(e) => setShow(e.target.value as Show)}><option value="active">Subscribed ({many("active")})</option><option value="unsubscribed">Unsubscribed ({many("unsubscribed")})</option><option value="all">Everyone ({people.length})</option></select></label>
          </div>
          {shown.length === 0 && <p>Nobody matches. Clear the search or show everyone.</p>}
          <ul className={shared.people}>
            {shown.slice(0, 200).map((p) => {
              const h = read.get(p.id);
              return (
                <li key={p.id}>
                  <span><b>{p.name ? <><bdi>{p.name}</bdi> <span className={styles.address}>{p.email}</span></> : p.email}</b><small>{p.status === "unsubscribed" ? `Unsubscribed ${p.unsubscribed_at ? day(p.unsubscribed_at) : ""}` : `${p.page === "import" ? "Imported" : "Joined"} ${day(p.created_at)}${p.page && p.page !== "import" ? ` from ${p.page}` : ""}`}{h && `, opened ${h.opened} of ${h.sent}`}</small>{p.tags.length > 0 && <span className={styles.chips}>{p.tags.map((t) => <i key={t}>{t}</i>)}</span>}</span>
                  <button type="button" className={styles.more} aria-expanded={open === p.id} aria-label={`Edit ${p.email}`} onClick={() => setOpen(open === p.id ? "" : p.id)}>{open === p.id ? "Close" : "Edit"}</button>
                  {open === p.id && (
                    <form className={styles.edit} onSubmit={(e) => { e.preventDefault(); const form = new FormData(e.currentTarget), about = { name: String(form.get("name") ?? "").trim(), tags: readTags(String(form.get("tags") ?? "")) }; void act(() => store.describe(p.id, about), (all) => all.map((x) => (x.id === p.id ? { ...x, ...about } : x)), "Saved."); }}>
                      <label>Name<input name="name" defaultValue={p.name} dir="auto" maxLength={120} /></label>
                      <label>Tags<input name="tags" defaultValue={p.tags.join(", ")} dir="auto" placeholder="vip, student" /></label>
                      <div className={shared.tools}>
                        <button>Save</button>
                        {p.status === "active" && <button type="button" onClick={() => act(() => store.unsubscribe(p.id), (all) => all.map((x) => (x.id === p.id ? { ...x, status: "unsubscribed", unsubscribed_at: new Date().toISOString() } : x)), `${p.email} won’t get the next issue.`)}>Unsubscribe</button>}
                        <button type="button" onClick={() => act(() => store.removeContact(p.id), (all) => all.filter((x) => x.id !== p.id), `${p.email} is deleted.`)}>Delete for good</button>
                      </div>
                      <p className={shared.help}>{p.status === "active" ? "Unsubscribe someone who asks to leave. Then an import can’t add them back by mistake." : "They left. If they want to come back, they can sign up again on your site."}</p>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
          {shown.length > 200 && <p className={shared.help}>Showing the first 200 of {shown.length}. Search to find someone, or export the list.</p>}
        </>
      )}
    </>
  );
}

function AddContacts({ store, people, onDone, onCancel }: { store: NewsletterStore; people: readonly Subscriber[]; onDone(note: string): Promise<void>; onCancel(): void }) {
  const [text, setText] = useState("");
  const [tags, setTags] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { contacts, unreadable } = useMemo(() => readContacts(text), [text]);
  const known = useMemo(() => new Set(people.map((p) => p.email)), [people]);
  const fresh = contacts.filter((c) => !known.has(c.email));
  const gone = fresh.filter((c) => c.status === "unsubscribed").length;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const n = await store.addContacts(fresh, readTags(tags));
      await onDone(`${count(n, "contact")} added.`);
    } catch (x) {
      setError(wordsOf(x));
      setBusy(false);
    }
  };
  return (
    <form className={styles.add} onSubmit={add} aria-label="Add or import contacts">
      <p>Type or paste addresses, one per line, or choose a CSV file. From Brevo: Contacts → select all → Export. Names come along.</p>
      <label className={shared.picker}><input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; if (/\.xlsx?$/i.test(file.name)) return setError("Save the spreadsheet as CSV first."); setError(""); setText(await file.text()); }} />Choose a CSV file</label>
      <label className={shared.alt}>Addresses<textarea rows={6} dir="auto" value={text} placeholder={"Mona <mona@example.com>\nahmed@example.com"} onChange={(e) => setText(e.target.value)} /></label>
      {text.trim() && (
        <ul className={styles.found} aria-live="polite">
          <li><b>{fresh.length - gone}</b> new</li>
          {contacts.length > fresh.length && <li><b>{contacts.length - fresh.length}</b> already on the list, and skipped</li>}
          {gone > 0 && <li><b>{gone}</b> marked as unsubscribed in the file, and kept that way</li>}
          {unreadable.length > 0 && <li><b>{unreadable.length}</b> without a readable address{unreadable.length <= 5 && `: ${unreadable.map((u) => u.slice(0, 60)).join(" · ")}`}</li>}
        </ul>
      )}
      <label className={shared.alt}>Tag them (optional)<input dir="auto" value={tags} placeholder="from brevo, students" onChange={(e) => setTags(e.target.value)} /></label>
      <label className={shared.check}><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />These people agreed to get my newsletter</label>
      {error && <p role="alert" className={shared.error}>{error}</p>}
      <div className={shared.tools}><button className="btn" disabled={busy || !agreed || !fresh.length || !fresh.every((c) => readEmail(c.email))}>{busy ? "Adding…" : fresh.length ? `Add ${count(fresh.length, "contact")}` : "Add contacts"}</button><button type="button" className="btn quiet" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}
