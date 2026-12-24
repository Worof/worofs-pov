"use client";
import { useEffect, useRef, useState } from "react";
import { percent, type Delivery, type Newsletter, type NewsletterResults } from "@/domain/newsletter";
import { csv } from "@/domain/subscriber";
import { withoutNames } from "@/features/newsletter/email";
import shared from "../studio.module.css";
import { count, day, downloadCsv } from "./download";
import { wordsOf, type Say } from "./NewsletterDesk";
import type { NewsletterStore } from "./newsletter-store";
import styles from "./newsletter.module.css";

const FILTERS = { all: "Everyone", opened: "Opened", quiet: "Didn’t open", clicked: "Clicked", left: "Unsubscribed", failed: "Failed" } as const;
type Filter = keyof typeof FILTERS;
const MATCH: Record<Filter, (d: Delivery) => boolean> = {
  all: () => true, opened: (d) => !!d.opened_at, quiet: (d) => d.status === "sent" && !d.opened_at, clicked: (d) => d.clicked.length > 0, left: (d) => !!d.unsubscribed_at, failed: (d) => d.status === "failed",
};
const said = (d: Delivery) => d.status === "failed" ? d.error || "Failed" : d.status !== "sent" ? "Waiting" : d.unsubscribed_at ? "Unsubscribed" : d.clicked.length ? "Clicked" : d.opened_at ? (d.opens > 1 ? `Opened ${d.opens} times` : "Opened") : "Not opened";

/** An issue that went out, or is going out right now. */
export function IssueReport({ store, issue, results: r, say, reload, publish, onRemoved }: { store: NewsletterStore; issue: Newsletter; results?: NewsletterResults; say: Say; reload(): Promise<void>; publish(): Promise<boolean>; onRemoved(): void }) {
  const [people, setPeople] = useState<readonly Delivery[]>([]);
  const [left, setLeft] = useState(r?.waiting ?? 0);
  const [paused, setPaused] = useState("");
  const [running, setRunning] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [onSite, setOnSite] = useState(issue.on_site);
  const stop = useRef(false);
  const drop = useRef<HTMLDialogElement>(null);
  const waiting = running || paused ? left : (r?.waiting ?? 0);

  useEffect(() => { store.deliveries(issue.id).then(setPeople).catch((e) => say({ text: wordsOf(e), bad: true })); }, [store, issue.id, say, r]);

  const go = async () => {
    setRunning(true); setPaused(""); stop.current = false;
    try {
      // The first readers may open the issue in their browser before the last ones have it.
      if (!r?.sent) void publish();
      for (;;) {
        const step = await store.next(issue.id);
        setLeft(step.left);
        if (step.paused) { setPaused(step.paused); break; }
        if (!step.left) { await publish(); say({ text: "Everyone has it now." }); break; }
        if (stop.current) { setPaused("Stopped. The rest are waiting."); break; }
      }
    } catch (e) {
      setPaused(wordsOf(e));
    }
    setRunning(false);
    await reload();
  };
  // A freshly started issue begins by itself. An issue that was interrupted waits for the button.
  const fresh = useRef(issue.status === "sending" && r?.sent === 0 && r.failed === 0);
  useEffect(() => {
    if (fresh.current) { fresh.current = false; void go(); }
    return () => { stop.current = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the screen opens
  }, []);

  const total = r?.people ?? 0;
  const shown = people.filter(MATCH[filter]);
  const clicks = issue.links.map((url, i) => ({ url, n: people.filter((d) => d.clicked.includes(i + 1)).length })).sort((a, b) => b.n - a.n);
  const most = Math.max(1, ...clicks.map((c) => c.n));

  return (
    <>
      <header className={shared.top}><div><h1 dir="auto">{withoutNames(issue.subject)}</h1><p>{issue.sent_at && `Sent ${day(issue.sent_at)}`}</p></div></header>
      {(waiting > 0 || running) && (
        <section className={styles.sending} aria-live="polite">
          <h2>{running ? "Sending…" : "Not finished yet"}</h2>
          <progress max={total} value={total - waiting} aria-label="Sent so far" />
          <p>{total - waiting} of {total} done.{running ? " Keep this page open until it finishes." : ""}</p>
          {paused && <p className={shared.error}>{paused}</p>}
          {running ? <button type="button" className="btn quiet" onClick={() => { stop.current = true; }}>Stop</button> : <button type="button" className="btn" onClick={go}>Continue sending</button>}
        </section>
      )}
      <dl className={styles.numbers}>
        <div><dt>Sent</dt><dd>{(r?.sent ?? 0).toLocaleString("en")}</dd><dd>{r?.failed ? `${r.failed} failed` : "none failed"}</dd></div>
        <div><dt>Opened</dt><dd>{percent(r?.opened ?? 0, r?.sent ?? 0)}</dd><dd>{count(r?.opened ?? 0, "person", "people")}</dd></div>
        <div><dt>Clicked</dt><dd>{percent(r?.clicked ?? 0, r?.sent ?? 0)}</dd><dd>{count(r?.clicked ?? 0, "person", "people")}</dd></div>
        <div><dt>Unsubscribed</dt><dd>{r?.unsubscribed ?? 0}</dd><dd>from this issue</dd></div>
        <div><dt>Read on the site</dt><dd>{issue.web_views.toLocaleString("en")}</dd><dd>{issue.web_views === 1 ? "view" : "views"}</dd></div>
      </dl>
      <p className={shared.help}>Openings are an estimate. Apple Mail opens every email by itself, and some readers block images. Clicks are the number to trust.</p>
      {clicks.length > 0 && (
        <section className={styles.links}><h2>Links</h2>
          <ul>{clicks.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer" dir="ltr">{c.url.endsWith(`/newsletter/${encodeURI(issue.slug)}`) ? "Read it in your browser" : c.url.replace(/^https?:\/\/(www\.)?/, "")}</a><span><i style={{ width: `${(c.n / most) * 100}%` }} /></span><b>{c.n}</b></li>)}</ul>
        </section>
      )}
      <section className={styles.readers}>
        <h2>People</h2>
        <div className={shared.tools}>
          <label className={styles.pick}>Show <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>{(Object.keys(FILTERS) as Filter[]).map((f) => <option key={f} value={f}>{FILTERS[f]} ({people.filter(MATCH[f]).length})</option>)}</select></label>
          <button type="button" onClick={() => downloadCsv(`${issue.slug}.csv`, csv([["email", "result", "opened", "times opened", "links clicked"], ...shown.map((d) => [d.email, said(d), d.opened_at?.slice(0, 16).replace("T", " ") ?? "", d.opens, d.clicked.map((n) => issue.links[n - 1] ?? "").join(" ")])]))}>Export this list</button>
          {!!r?.failed && !running && <button type="button" onClick={async () => { try { await store.retry(issue.id); await reload(); await go(); } catch (e) { say({ text: wordsOf(e), bad: true }); } }}>Try the {r.failed} failed again</button>}
        </div>
        <ul className={shared.people}>{shown.slice(0, 200).map((d) => <li key={d.id}><b>{d.email}</b><span>{said(d)}</span></li>)}</ul>
        {shown.length > 200 && <p className={shared.help}>Showing the first 200. Export the list to see all {shown.length}.</p>}
      </section>
      <div className={shared.bar}>
        <label className={shared.check}><input type="checkbox" checked={onSite} onChange={async (e) => { const on = e.target.checked; setOnSite(on); try { await store.showOnSite(issue.id, on); await publish(); await reload(); say({ text: on ? "It’s on the Newsletter page." : "It’s off the site." }); } catch (x) { setOnSite(!on); say({ text: wordsOf(x), bad: true }); } }} />Show on the Newsletter page</label>
        <button type="button" className={shared.danger} disabled={running} onClick={() => drop.current?.showModal()}>Delete</button>
      </div>
      <dialog ref={drop} className={shared.dialog} aria-labelledby="gone-title"><h2 id="gone-title">Delete this issue and its results?</h2><p>The emails people received stay in their inboxes, but links inside them will lead to your Newsletter page. Unsubscribing keeps working.</p><div className={shared.tools}><button type="button" className="btn" onClick={async () => { try { await store.remove(issue.id); void publish(); onRemoved(); } catch (e) { say({ text: wordsOf(e), bad: true }); drop.current?.close(); } }}>Delete issue</button><button type="button" className="btn quiet" onClick={() => drop.current?.close()}>Keep it</button></div></dialog>
    </>
  );
}
