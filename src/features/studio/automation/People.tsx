"use client";
import { useCallback, useEffect, useState } from "react";
import type { Automation, Step } from "@/domain/automation";
import { count, day } from "../newsletter/download";
import { wordsOf, type Say } from "../newsletter/NewsletterDesk";
import shared from "../studio.module.css";
import type { AutomationStore, Traveller } from "./automation-store";
import { STEP_TYPES } from "./step-types";
import { findStep } from "./tree";
import styles from "./automation.module.css";

/** Who is inside, where they stand, and a way to add or stop someone. */
export function People({ store, automation, steps, reload, say }: { store: AutomationStore; automation: Automation; steps: readonly Step[]; reload(): Promise<void>; say: Say }) {
  const [people, setPeople] = useState<readonly Traveller[] | null>(null);
  const [who, setWho] = useState<"one" | "tag" | "all">("one");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => store.people(automation.id).then(setPeople).catch((e) => say({ text: wordsOf(e), bad: true })), [store, automation.id, say]);
  useEffect(() => { void load(); }, [load]);
  const place = (p: Traveller) => {
    if (p.status === "done") return `Finished ${p.ended_at ? day(p.ended_at) : ""}`;
    if (p.status === "stopped") return p.reason || "Stopped";
    const s = p.step ? findStep(steps, p.step) : undefined;
    return `${s ? STEP_TYPES[s.type].name : "On the way"}, ${new Date(p.due_at) > new Date() ? `until ${new Date(p.due_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "any minute now"}${p.reason ? `. ${p.reason}` : ""}`;
  };
  return (
    <div className={styles.people}>
      <form className={styles.enter} onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { const n = await store.add(automation.id, who === "one" ? { email: value } : who === "tag" ? { tag: value } : {}); say({ text: n ? `${count(n, "person", "people")} added.` : "Nobody was added. They may be inside already, or not subscribed." }); void store.run().then(load, () => {}); await Promise.all([load(), reload()]); } catch (x) { say({ text: wordsOf(x), bad: true }); } setBusy(false); }}>
        <label>Add people now<select value={who} onChange={(e) => setWho(e.target.value as typeof who)}><option value="one">One person</option><option value="tag">Everyone with a tag</option><option value="all">All contacts</option></select></label>
        {who !== "all" && <label>{who === "one" ? "Their email" : "Tag"}<input required value={value} dir="auto" type={who === "one" ? "email" : "text"} onChange={(e) => setValue(e.target.value)} /></label>}
        <button className="btn quiet" disabled={busy || automation.status !== "on"}>{busy ? "Adding…" : "Add"}</button>
      </form>
      {automation.status !== "on" && <p className={shared.help}>Turn the automation on to add people.</p>}
      {people?.length === 0 && <p>Nobody has been through it yet.</p>}
      <ul className={shared.people}>
        {people?.map((p) => <li key={p.id}><span><b>{p.subscribers?.name || p.subscribers?.email || "Deleted contact"}</b><small>{p.subscribers?.name && `${p.subscribers.email}, `}started {day(p.started_at)}</small></span><span>{place(p)}</span>{p.status === "active" && <span className={shared.tools}><button type="button" onClick={async () => { try { await store.stop(p.id); await Promise.all([load(), reload()]); } catch (e) { say({ text: wordsOf(e), bad: true }); } }}>Stop</button></span>}</li>)}
      </ul>
      {people?.length === 300 && <p className={shared.help}>Showing the latest 300.</p>}
    </div>
  );
}
