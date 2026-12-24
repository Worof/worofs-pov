"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { Automation } from "@/domain/automation";
import type { Tools } from "../fields";
import { count } from "../newsletter/download";
import { wordsOf, type Say } from "../newsletter/NewsletterDesk";
import type { StudioStore } from "../store";
import shared from "../studio.module.css";
import type { AutomationResults, RunnerState } from "./automation-store";
import { Designer } from "./Designer";
import { TRIGGERS, WEEKDAYS, countSteps } from "./step-types";
import { TEMPLATES, fromTemplate } from "./templates";
import styles from "./automation.module.css";

const STATUS = { draft: "Draft", on: "On", paused: "Paused" } as const;

/** The Automations area: the list, the starting points and the designer. */
export function AutomationDesk({ store: studio, tools, at, say }: { store: StudioStore; tools: Tools; at: string; say: Say }) {
  const store = studio.automation;
  const [all, setAll] = useState<readonly Automation[] | null>(null);
  const [results, setResults] = useState<readonly AutomationResults[]>([]);
  const [issues, setIssues] = useState<readonly { id: string; subject: string }[]>([]);
  const [runner, setRunner] = useState<RunnerState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, r, i] = await Promise.all([store.list(), store.results(), store.issues()]);
      setResults(r); setIssues(i); setAll(a); setError("");
    } catch (e) {
      setError(wordsOf(e));
    }
  }, [store]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the data lives in the database
    void load();
    // Opening the studio also takes whatever is due.
    store.state().then((s) => { setRunner(s); if (s.ready) return store.run(); }).catch((e) => setRunner({ ready: false, problem: wordsOf(e) }));
  }, [load, store]);

  const mine = useMemo<Tools>(() => ({ ...tools, options: (type) => type === "weekday" ? WEEKDAYS : type === "issue" ? issues.map((i) => ({ value: i.id, label: i.subject })) : type === "automation" ? (all ?? []).filter((a) => a.id !== at).map((a) => ({ value: a.id, label: a.name })) : tools.options(type) }), [tools, issues, all, at]);

  if (error) return <><h1>Automations</h1><p role="alert" className={shared.errors}>{error}</p><p><button className="btn" onClick={load}>Try again</button></p></>;
  if (!all) return <p role="status">Loading…</p>;
  const one = all.find((a) => a.id === at);
  const of = new Map(results.map((r) => [r.automation_id, r]));

  if (at === "new") {
    return (
      <>
        <p className={shared.back}><a href="#automation">All automations</a></p>
        <header className={shared.top}><div><h1>Where to start</h1><p>Pick one and change anything. It stays off until you turn it on.</p></div></header>
        <ul className={styles.templates}>
          {TEMPLATES.map((t) => (
            <li key={t.name || "blank"}>
              <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const a = await store.save({ ...fromTemplate(t), status: "draft" }); setAll([a, ...all]); location.replace(`#automation/${a.id}`); } catch (e) { say({ text: wordsOf(e), bad: true }); } setBusy(false); }}>
                <PixelIcon name={t.icon} /><span><b>{t.name || "Blank"}</b><span>{t.about}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (at) {
    if (!one) return <p>This automation isn’t here any more. <a href="#automation">See all automations</a></p>;
    return <Designer key={one.id} automation={one} all={all} issues={issues} results={of.get(one.id)} store={store} tools={mine} runner={runner} say={say} reload={load}
      onSaved={(a) => setAll((now) => (now ?? []).map((x) => (x.id === a.id ? a : x)))} onRemoved={() => { setAll(all.filter((a) => a.id !== one.id)); location.replace("#automation"); }} />;
  }
  return (
    <>
      <header className={shared.top}><div><h1>Automations</h1><p>Something happens, and the steps you drew run by themselves, day and night.</p></div><a className="btn" href="#automation/new">New automation</a></header>
      {runner && !runner.ready && <p className={shared.notice}>{runner.problem ?? <>You can design now. To run them, <a href="#newsletter">connect Brevo</a> first.</>}</p>}
      {runner?.ready && !runner.clock && <p className={shared.notice}>The clock isn’t running yet, so waits only end while your studio is open or someone subscribes. Run <code>supabase/clock/automation_clock.sql</code> once in the Supabase SQL editor.</p>}
      {all.length === 0 && <p>None yet. A welcome email is a good first one.</p>}
      <ul className={`${shared.list} ${styles.flows}`}>
        {all.map((a) => {
          const r = of.get(a.id);
          return (
            <li key={a.id}>
              <a href={`#automation/${a.id}`}>
                <span className={styles.badge} aria-hidden="true"><PixelIcon name={TRIGGERS[a.trigger.type]?.icon ?? "bolt"} /></span>
                <span><b dir="auto">{a.name || "Untitled"}</b><small>{TRIGGERS[a.trigger.type]?.name}, {count(countSteps(a.steps), "step")}</small></span>
                {!!r?.entered && <span className={styles.tally}>{r.active} inside, {r.finished} finished</span>}
                <em data-status={a.status}>{STATUS[a.status]}</em>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
