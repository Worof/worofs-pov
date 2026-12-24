"use client";
import { useCallback, useEffect, useState } from "react";
import type { Newsletter, NewsletterResults } from "@/domain/newsletter";
import type { Subscriber } from "@/domain/subscriber";
import type { Tools } from "../fields";
import { StudioError, type Row, type StudioStore } from "../store";
import shared from "../studio.module.css";
import { Contacts } from "./Contacts";
import { IssueEditor } from "./IssueEditor";
import { IssueList } from "./IssueList";
import { IssueReport } from "./IssueReport";
import type { ContactResults, SendingState } from "./newsletter-store";
import styles from "./newsletter.module.css";

export type Say = (note: { text: string; bad?: boolean } | null) => void;
export const wordsOf = (e: unknown) => (e instanceof StudioError ? e.message : "That didn’t work. Try again.");

/** The Newsletter area: issues, contacts and results. It loads once and hands each screen what it shows. */
export function NewsletterDesk({ store: studio, rows, tools, at, say }: { store: StudioStore; rows: readonly Row[]; tools: Tools; at: string; say: Say }) {
  const store = studio.newsletter;
  const [issues, setIssues] = useState<readonly Newsletter[] | null>(null);
  const [people, setPeople] = useState<readonly Subscriber[]>([]);
  const [results, setResults] = useState<readonly NewsletterResults[]>([]);
  const [habits, setHabits] = useState<readonly ContactResults[]>([]);
  const [sending, setSending] = useState<SendingState | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [i, p, r, h] = await Promise.all([store.issues(), store.contacts(), store.results(), store.contactResults()]);
      setPeople(p); setResults(r); setHabits(h); setIssues(i); setError("");
    } catch (e) {
      setError(wordsOf(e));
    }
  }, [store]);
  const check = useCallback(() => store.sending().then(setSending).catch((e) => setSending({ ready: false, problem: wordsOf(e) })), [store]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the data lives in the database
  useEffect(() => { void load(); void check(); }, [load, check]);

  if (error) return <><h1>Newsletter</h1><p role="alert" className={shared.errors}>{error}</p><p><button className="btn" onClick={load}>Try again</button></p></>;
  if (!issues) return <p role="status">Loading…</p>;

  const active = people.filter((p) => p.status === "active").length;
  const issue = issues.find((i) => i.id === at);
  const keep = (saved: Newsletter) => setIssues((all) => (all!.some((i) => i.id === saved.id) ? all!.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...all!]));
  const list = at === "" || at === "contacts";

  return (
    <>
      {list && (
        <nav className={styles.tabs} aria-label="Newsletter">
          <a href="#newsletter" aria-current={at === "" ? "page" : undefined}>Issues</a>
          <a href="#newsletter/contacts" aria-current={at === "contacts" ? "page" : undefined}>Contacts <small>{active}</small></a>
        </nav>
      )}
      {!list && <p className={shared.back}><a href="#newsletter">All issues</a>{issue && issue.status !== "draft" && issue.on_site && <a href={`/newsletter/${issue.slug}`} target="_blank" rel="noreferrer">See it on the site</a>}</p>}
      {at === "contacts" ? <Contacts store={store} people={people} habits={habits} setPeople={setPeople} reload={load} say={say} />
        : at === "" ? <IssueList issues={issues} results={results} people={people} sending={sending} onCheck={check} />
        : at === "new" || issue?.status === "draft" ? (
          <IssueEditor key={issue?.id ?? "new"} store={store} issue={issue} issues={issues} posts={rows.filter((r) => r.type === "post")} tools={tools} active={active} sending={sending} say={say}
            onSaved={(saved) => { keep(saved); if (location.hash === "#newsletter/new") location.replace(`#newsletter/${saved.id}`); }}
            onRemoved={(gone) => { setIssues(issues.filter((i) => i.id !== gone.id)); location.replace("#newsletter"); }}
            onStarted={load} />
        ) : issue ? (
          <IssueReport key={issue.id} store={store} issue={issue} results={results.find((r) => r.newsletter_id === issue.id)} say={say} reload={load} publish={() => studio.publish()}
            onRemoved={() => { setIssues(issues.filter((i) => i.id !== issue.id)); location.replace("#newsletter"); }} />
        ) : <p>This issue isn’t here any more. <a href="#newsletter">See all issues</a></p>}
    </>
  );
}
