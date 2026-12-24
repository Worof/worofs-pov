"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { problemsOf, type Automation, type Step, type Trigger } from "@/domain/automation";
import { percent } from "@/domain/newsletter";
import type { Tools } from "../fields";
import { Fields } from "../fields";
import { wordsOf, type Say } from "../newsletter/NewsletterDesk";
import shared from "../studio.module.css";
import { forget, keep, recall } from "../working-copy";
import type { AutomationResults, AutomationStore, RunnerState, StepCount } from "./automation-store";
import { Flow, type FlowActions } from "./Flow";
import { People } from "./People";
import { Rehearsal } from "./Rehearsal";
import { StepPanel, TriggerPanel } from "./StepPanel";
import { GROUPS, OPTION_FIELDS, STEP_TYPES, emailProblems, tidy, tidyTrigger } from "./step-types";
import { copyStep, findStep, gapOf, insertStep, moveStep, newId, removeStep, updateStep, type Gap } from "./tree";
import styles from "./automation.module.css";

type Design = Pick<Automation, "name" | "trigger" | "steps" | "options">;
type Tab = "design" | "rehearse" | "people" | "rules";
const TABS: readonly [Tab, string][] = [["design", "Design"], ["rehearse", "Rehearse"], ["people", "People"], ["rules", "Rules"]];
const designOf = ({ name, trigger, steps, options }: Automation): Design => ({ name, trigger, steps, options });
const neat = (d: Design): Design => ({ ...d, trigger: tidyTrigger(d.trigger), steps: d.steps.map(tidy) });

interface Props {
  automation: Automation;
  all: readonly Automation[];
  issues: readonly { id: string; subject: string }[];
  results?: AutomationResults;
  store: AutomationStore;
  tools: Tools;
  runner: RunnerState | null;
  say: Say;
  reload(): Promise<void>;
  onSaved(a: Automation): void;
  onRemoved(): void;
}

export function Designer({ automation, all, issues, results, store, tools, runner, say, reload, onSaved, onRemoved }: Props) {
  const key = `automation/${automation.id}`;
  const stored = useMemo(() => designOf(automation), [automation]);
  const [past, setPast] = useState<readonly Design[]>([]);
  const [design, setDesign] = useState<Design>(() => recall<Design>(key) ?? stored);
  const [future, setFuture] = useState<readonly Design[]>([]);
  const [tab, setTab] = useState<Tab>("design");
  const [picked, setPicked] = useState<string>("");
  const [gap, setGap] = useState<Gap | null>(null);
  const [counts, setCounts] = useState<readonly StepCount[]>([]);
  const [busy, setBusy] = useState(false);
  const [strict, setStrict] = useState(false);
  const [zoom, setZoom] = useState(1);
  const palette = useRef<HTMLDialogElement>(null);
  const drop = useRef<HTMLDialogElement>(null);
  const typing = useRef("");
  const dirty = JSON.stringify(neat(design)) !== JSON.stringify(neat(stored));
  const problems = useMemo(() => problemsOf(neat(design), emailProblems), [design]);
  const nameOf = useCallback((id: string) => all.find((a) => a.id === id)?.name ?? issues.find((i) => i.id === id)?.subject ?? "Something deleted", [all, issues]);

  useEffect(() => { if (dirty) keep(key, design); else forget(key); }, [dirty, key, design]);
  useEffect(() => { store.counts(automation.id).then(setCounts).catch(() => {}); }, [store, automation.id, results]);

  // What was said here is about this automation only.
  useEffect(() => () => say(null), [say]);
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = canvas.current; if (c) c.scrollLeft = (c.scrollWidth - c.clientWidth) / 2; }, [tab, zoom, picked]);

  /** Every change can be undone. Typing in one place counts as a single change. */
  const change = (edit: (d: Design) => Design, place = "") => {
    if (!place || typing.current !== place) setPast((p) => [...p.slice(-60), design]);
    typing.current = place;
    setFuture([]);
    setDesign(edit);
  };
  const undo = () => { const last = past.at(-1); if (!last) return; typing.current = ""; setPast(past.slice(0, -1)); setFuture([design, ...future]); setDesign(last); };
  const redo = () => { const [next, ...rest] = future; if (!next) return; typing.current = ""; setPast([...past, design]); setFuture(rest); setDesign(next); };
  const steps = (edit: (s: Step[]) => Step[]) => change((d) => ({ ...d, steps: edit(d.steps) }));

  const actions: FlowActions = {
    pick: (id) => setPicked(id),
    add: (g) => { setGap(g); palette.current?.showModal(); },
    move: (id, to) => steps((s) => moveStep(s, id, to)),
  };
  const nudge = (id: string, by: -1 | 1) => { const g = gapOf(design.steps, id); if (g && g.index + by >= 0) steps((s) => moveStep(s, id, { ...g, index: by < 0 ? g.index - 1 : g.index + 2 })); };
  const addStep = (type: Step["type"]) => {
    const step: Step = { id: newId(), type, ...STEP_TYPES[type].start, ...(STEP_TYPES[type].branches && { yes: [], no: [] }) };
    if (gap) steps((s) => insertStep(s, gap, step));
    palette.current?.close();
    setPicked(step.id);
  };

  const save = async (status = automation.status) => {
    const found = status === "on" ? problemsOf(neat(design), emailProblems) : new Map<string, string[]>();
    if (found.size) {
      setStrict(true); setTab("design");
      const first = [...found.keys()].find(Boolean);
      if (first) setPicked(first);
      say({ text: found.get("")?.[0] ?? `${found.size === 1 ? "One step needs" : `${found.size} places need`} your attention before it can run.`, bad: true });
      return;
    }
    setBusy(true); say(null);
    try {
      const a = await store.save({ ...neat(design), status }, automation.id);
      forget(key); setDesign(designOf(a)); onSaved(a); setStrict(false);
      say({ text: status !== automation.status ? { on: "It’s on.", paused: "Paused. People inside wait where they are.", draft: "It’s a draft again." }[status] : "Saved." });
      if (status === "on") void store.run().catch(() => {});
    } catch (e) {
      say({ text: wordsOf(e), bad: true });
    }
    setBusy(false);
  };

  const step = picked && picked !== "trigger" ? findStep(design.steps, picked) : undefined;
  const on = automation.status === "on";
  return (
    <div className={styles.designer} onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !(e.target as Element).closest("input, textarea")) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } }}>
      <p className={shared.back}><a href="#automation">All automations</a></p>
      <header className={styles.head}>
        <input aria-label="Name of the automation" dir="auto" maxLength={120} value={design.name} onChange={(e) => change((d) => ({ ...d, name: e.target.value }), "name")} />
        <em data-status={automation.status}>{on ? "On" : automation.status === "paused" ? "Paused" : "Draft"}</em>
        <div className={styles.buttons}>
          <button type="button" className="btn quiet" disabled={busy || !dirty} onClick={() => save()}>{busy ? "Saving…" : dirty ? "Save" : "Saved"}</button>
          {on ? <button type="button" className="btn" disabled={busy} onClick={() => save("paused")}>Pause</button> : <button type="button" className="btn" disabled={busy || !runner?.ready} title={runner?.ready ? undefined : "Connect Brevo first, on the Newsletter page"} onClick={() => save("on")}>Turn on</button>}
        </div>
      </header>
      {on && dirty && <p className={shared.help}>Your changes start working when you save them.</p>}
      {!!results?.entered && <p className={styles.sum}>{results.entered} entered, {results.active} inside now, {results.finished} finished. {results.sent > 0 && `${results.sent} emails, ${percent(results.opened, results.sent)} opened, ${percent(results.clicked, results.sent)} clicked.`}</p>}
      <nav className={styles.tabs} aria-label="Automation">{TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); say(null); }}>{label}</button>)}
        {tab === "design" && <span className={styles.tools}>
          <button type="button" disabled={!past.length} onClick={undo}>Undo</button><button type="button" disabled={!future.length} onClick={redo}>Redo</button>
          <button type="button" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.1)}>−</button><button type="button" aria-label="Zoom in" disabled={zoom >= 1.2} onClick={() => setZoom(zoom + 0.1)}>+</button>
        </span>}
      </nav>

      {tab === "design" && (
        <div className={styles.table} data-open={!!picked || undefined}>
          <div ref={canvas} className={styles.canvas}><Flow trigger={design.trigger} steps={design.steps} picked={picked} problems={problems} strict={strict} counts={counts} nameOf={nameOf} zoom={zoom} actions={actions} /></div>
          {picked && (step || picked === "trigger") && (
            <aside className={styles.panel} data-wide={step?.type === "email" || undefined} aria-label="Details">
              <button type="button" className={styles.close} onClick={() => setPicked("")}>Close</button>
              {step ? (
                <StepPanel key={step.id} step={step} problems={problems.get(step.id) ?? []} store={store} tools={tools} say={say} ready={!!runner?.ready}
                  onChange={(edit) => change((d) => ({ ...d, steps: updateStep(d.steps, step.id, edit) }), step.id)}
                  onMove={(by) => nudge(step.id, by)}
                  onCopy={() => { const g = gapOf(design.steps, step.id)!, twin = copyStep(step); steps((s) => insertStep(s, { ...g, index: g.index + 1 }, twin)); setPicked(twin.id); }}
                  onRemove={() => { steps((s) => removeStep(s, step.id)); setPicked(""); }} />
              ) : <TriggerPanel trigger={design.trigger} problems={problems.get("trigger") ?? []} tools={tools} onChange={(edit) => change((d) => ({ ...d, trigger: edit(d.trigger) as Trigger }), "trigger")} />}
            </aside>
          )}
        </div>
      )}
      {tab === "rehearse" && <Rehearsal design={neat(design)} nameOf={nameOf} />}
      {tab === "people" && <People store={store} automation={automation} steps={design.steps} reload={reload} say={say} />}
      {tab === "rules" && (
        <div className={`${shared.form} ${styles.rules}`}>
          <Fields fields={OPTION_FIELDS} value={design.options as Record<string, unknown>} onChange={(edit) => change((d) => ({ ...d, options: edit(d.options as Record<string, unknown>) }), "rules")} tools={tools} />
          <p className={shared.help}>Someone who unsubscribes leaves every automation at once.</p>
          <div><button type="button" className={shared.danger} onClick={() => drop.current?.showModal()}>Delete this automation</button></div>
        </div>
      )}

      <dialog ref={palette} className={`${shared.dialog} ${styles.palette}`} aria-labelledby="palette-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <header><h2 id="palette-title">What happens next?</h2><button type="button" className={styles.close} onClick={() => palette.current?.close()}>Close</button></header>
        {GROUPS.map(([title, types]) => <section key={title}><h3>{title}</h3><div>{types.map((t) => <button key={t} type="button" onClick={() => addStep(t)}><PixelIcon name={STEP_TYPES[t].icon} /><span><b>{STEP_TYPES[t].name}</b><span>{STEP_TYPES[t].about}</span></span></button>)}</div></section>)}
      </dialog>
      <dialog ref={drop} className={shared.dialog} aria-labelledby="drop-flow"><h2 id="drop-flow">Delete “{automation.name}”?</h2><p>Everyone inside stops, and its results go too. To keep them, pause it instead.</p><div className={shared.tools}><button type="button" className="btn" onClick={async () => { try { await store.remove(automation.id); forget(key); onRemoved(); } catch (e) { drop.current?.close(); say({ text: wordsOf(e), bad: true }); } }}>Delete automation</button><button type="button" className="btn quiet" onClick={() => drop.current?.close()}>Keep it</button></div></dialog>
    </div>
  );
}
