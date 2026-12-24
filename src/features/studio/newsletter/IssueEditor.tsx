"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { clean, slugify } from "@/cms/clean";
import type { Field } from "@/cms/fields";
import { typeOf } from "@/cms/schema";
import { site } from "@/content/site";
import type { Issue } from "@/domain/issue";
import type { Newsletter, NewsletterDraft } from "@/domain/newsletter";
import { forEveryone, issueProblems, withoutNames } from "@/features/newsletter/email";
import { Letter } from "@/features/newsletter/Letter";
import { Fields, type Tools } from "../fields";
import { freeSlug } from "../order";
import type { Row } from "../store";
import shared from "../studio.module.css";
import { forget, keep, recall } from "../working-copy";
import { count } from "./download";
import { wordsOf, type Say } from "./NewsletterDesk";
import type { NewsletterStore, SendingState } from "./newsletter-store";
import styles from "./newsletter.module.css";

const TOP: readonly Field[] = [
  { name: "subject", label: "Subject", kind: "text", required: true, help: "Also the title of the issue. {{name|friend}} becomes the reader’s name, or “friend” if you don’t have it." },
  { name: "preheader", label: "Preview line", kind: "text", help: "The inbox shows it next to the subject." },
  { name: "lang", label: "Language", kind: "select", options: [{ value: "ar", label: "Arabic" }, { value: "en", label: "English" }] },
  { name: "format", label: "Design", kind: "select", options: [{ value: "text", label: "Written here, in the site’s own design" }, { value: "html", label: "My own HTML" }] },
];
const TEXT: Field = { name: "body", label: "Text", kind: "markdown", required: true, help: "The heading, list, link and image buttons work as they do in blog posts." };
const HTML: Field = { name: "body", label: "HTML", kind: "long", required: true, help: "Paste a complete email, such as your Brevo issues. {{ unsubscribe }}, {{ mirror }} and {{ name }} are filled in for each reader." };
const LAST: readonly Field[] = [{ name: "on_site", label: "Show it on the Newsletter page after sending", kind: "toggle" }];
const EMPTY: NewsletterDraft = { slug: "", subject: "", preheader: "", lang: "ar", format: "text", body: "", on_site: true };
const contentOf = ({ slug, subject, preheader, lang, format, body, on_site }: NewsletterDraft): NewsletterDraft => ({ slug, subject, preheader, lang, format, body, on_site });

/** A blog post as an issue: its text, its closing question and its sources. */
function fromPost(row: Row): NewsletterDraft {
  const p = clean(typeOf("post").fields, row.data) as unknown as Issue;
  const ar = p.lang === "ar";
  const body = [p.image && `![${p.image.alt}](${p.image.src})`, p.body, p.question && `## ${ar ? "سؤال ليك" : "A question for you"}\n\n${p.question}`, p.sources.length > 0 && `## ${ar ? "مصادر وقراءة أكتر" : "Sources and further reading"}\n\n${p.sources.map((s) => `- [${s.title}](${s.url})${s.note ? `: ${s.note}` : ""}`).join("\n")}`].filter(Boolean).join("\n\n");
  return { ...EMPTY, subject: p.title, preheader: p.excerpt, lang: p.lang, body };
}

interface Props {
  store: NewsletterStore;
  issue?: Newsletter;
  issues: readonly Newsletter[];
  posts: readonly Row[];
  tools: Tools;
  active: number;
  sending: SendingState | null;
  say: Say;
  onSaved(issue: Newsletter): void;
  onRemoved(issue: Newsletter): void;
  onStarted(): Promise<void>;
}

export function IssueEditor({ store, issue, issues, posts, tools, active, sending, say, onSaved, onRemoved, onStarted }: Props) {
  const key = `newsletter/${issue?.id ?? "new"}`;
  const stored = useMemo(() => (issue ? contentOf(issue) : EMPTY), [issue]);
  const [draft, setDraft] = useState<NewsletterDraft>(() => recall<NewsletterDraft>(key) ?? stored);
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [preview, setPreview] = useState(false);
  const ask = useRef<HTMLDialogElement>(null);
  const drop = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(stored);

  useEffect(() => { if (dirty) keep(key, draft); else forget(key); }, [dirty, key, draft]);

  /** Runs one action at a time and shows what went wrong, if anything. */
  const run = async (name: string, work: () => Promise<void>) => {
    setBusy(name); setErrors([]); say(null);
    try { await work(); } catch (e) { say({ text: wordsOf(e), bad: true }); scrollTo(0, 0); }
    setBusy("");
  };
  const save = async (): Promise<Newsletter> => {
    if (issue && !dirty) return issue;
    const taken = new Set(issues.filter((i) => i.id !== issue?.id).map((i) => i.slug));
    const saved = await store.save({ ...draft, slug: issue?.slug && issue.subject === draft.subject ? issue.slug : freeSlug(slugify(withoutNames(draft.subject)) || "issue", taken) }, issue?.id);
    forget(key);
    setDraft(contentOf(saved));
    onSaved(saved);
    return saved;
  };
  const ready = () => { const found = issueProblems(draft); setErrors(found); if (found.length) scrollTo(0, 0); return !found.length; };

  if (preview) {
    return (
      <div className={shared.preview}>
        <div className={shared.bar}><button type="button" className="btn" onClick={() => setPreview(false)}>Back to editing</button><p>This is how it arrives. Only you can see it.</p></div>
        <div className={styles.inbox}><b dir="auto">{withoutNames(draft.subject)}</b><span dir="auto">{withoutNames(draft.preheader)}</span></div>
        <div className={styles.frame}><Letter title="Preview" html={forEveryone(draft, site.url)} /></div>
      </div>
    );
  }

  return (
    <form className={shared.form} onSubmit={(e) => { e.preventDefault(); if (ready()) ask.current?.showModal(); }}>
      <h1 dir="auto">{withoutNames(draft.subject) || "New issue"}</h1>
      {errors.length > 0 && <div role="alert" className={shared.errors}><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
      {!issue && !draft.body && posts.length > 0 && (
        <div className={shared.field}>
          <label htmlFor="from-post">Start from a blog post</label>
          <select id="from-post" value="" onChange={(e) => { const row = posts.find((p) => p.id === e.target.value); if (row) setDraft(fromPost(row)); }}>
            <option value="">Start empty</option>
            {posts.map((p) => <option key={p.id} value={p.id}>{String((p.data as { title?: string }).title ?? p.slug)}</option>)}
          </select>
        </div>
      )}
      <Fields fields={[...TOP, draft.format === "html" ? HTML : TEXT, ...LAST]} value={draft as unknown as Record<string, unknown>} onChange={(update) => setDraft((d) => update(d as unknown as Record<string, unknown>) as unknown as NewsletterDraft)} tools={tools} />
      {draft.format === "html" && <label className={shared.picker}><input type="file" accept=".html,.htm,text/html" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; const body = await file.text(); setDraft((d) => ({ ...d, body, subject: d.subject || (new DOMParser().parseFromString(body, "text/html").title ?? "") })); }} />Choose an HTML file</label>}
      <div className={shared.bar}>
        <button className="btn" disabled={!!busy}>Send…</button>
        <button type="button" className="btn quiet" disabled={!!busy || (!!issue && !dirty)} onClick={() => run("save", async () => { await save(); say({ text: "Draft saved." }); })}>{busy === "save" ? "Saving…" : "Save draft"}</button>
        <button type="button" className="btn quiet" onClick={() => { setPreview(true); scrollTo(0, 0); }}>Preview</button>
        <button type="button" className="btn quiet" disabled={!!busy || !sending?.ready} title={sending?.ready ? undefined : "Connect Brevo first"} onClick={() => ready() && run("test", async () => { const to = await store.test((await save()).id); say({ text: `A test is on its way to ${to}.` }); })}>{busy === "test" ? "Sending…" : "Send me a test"}</button>
        {issue && <button type="button" className={shared.danger} disabled={!!busy} onClick={() => drop.current?.showModal()}>Delete</button>}
      </div>

      <dialog ref={ask} className={shared.dialog} aria-labelledby="send-title">
        <h2 id="send-title">{sending?.ready && active ? `Send to ${count(active, "person", "people")}?` : "Not ready to send"}</h2>
        {!sending?.ready ? <p>{sending?.problem ?? "Brevo isn’t connected yet. Save the draft, then follow the steps on the Newsletter page."}</p> : !active ? <p>You have no contacts yet. Add or import some first.</p> : (
          <><p dir="auto"><b>{withoutNames(draft.subject)}</b></p><p>It can’t be changed or called back once it goes out. Send yourself a test first if you haven’t.</p>{sending.left !== undefined && sending.left < active && <p>Brevo lets you send {count(sending.left, "more email")} today. The rest will wait, and you can continue tomorrow.</p>}</>
        )}
        <div className={shared.tools}>
          {sending?.ready && active > 0 && <button type="button" className="btn" disabled={!!busy} onClick={() => run("send", async () => { try { await store.start((await save()).id); await onStarted(); } finally { ask.current?.close(); } })}>{busy === "send" ? "Starting…" : `Send to ${count(active, "person", "people")}`}</button>}
          <button type="button" className="btn quiet" onClick={() => ask.current?.close()}>Not yet</button>
        </div>
      </dialog>
      {issue && <dialog ref={drop} className={shared.dialog} aria-labelledby="drop-title"><h2 id="drop-title">Delete this draft?</h2><p>It can’t be brought back.</p><div className={shared.tools}><button type="button" className="btn" disabled={!!busy} onClick={() => run("delete", async () => { await store.remove(issue.id); forget(key); onRemoved(issue); })}>Delete draft</button><button type="button" className="btn quiet" onClick={() => drop.current?.close()}>Keep it</button></div></dialog>}
    </form>
  );
}
