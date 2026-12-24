"use client";
import { useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { Branch, Step, Trigger } from "@/domain/automation";
import type { StepCount } from "./automation-store";
import { STEP_TYPES, TRIGGERS, lineOf, triggerLine } from "./step-types";
import { findStep, gapKey, type Gap } from "./tree";
import styles from "./automation.module.css";

export interface FlowActions {
  pick(id: string): void;
  add(gap: Gap): void;
  move(id: string, to: Gap): void;
}
interface Props {
  trigger: Trigger;
  steps: readonly Step[];
  picked: string;
  problems: ReadonlyMap<string, readonly string[]>;
  /** After a failed attempt to turn it on, every problem is marked. */
  strict: boolean;
  counts: readonly StepCount[];
  nameOf(id: string): string;
  zoom: number;
  actions: FlowActions;
}

/** The workflow, drawn from top to bottom. Cards can be dragged onto any plus sign, or moved with the buttons in their panel. */
export function Flow({ trigger, steps, picked, problems, strict, counts, nameOf, zoom, actions }: Props) {
  const [held, setHeld] = useState<string>("");
  const [over, setOver] = useState("");
  const passed = (id: string, outcome?: string) => counts.filter((c) => c.step === id && (!outcome || c.outcome === outcome)).reduce((n, c) => n + c.n, 0);
  const carried = held ? findStep(steps, held) : undefined;

  const plus = (gap: Gap) => {
    const key = gapKey(gap), open = !!held && !(gap.parent && carried && findStep([carried], gap.parent));
    return (
      <div className={styles.link} data-over={over === key || undefined} data-open={open || undefined}
        onDragOver={(e) => { if (open) { e.preventDefault(); setOver(key); } }} onDragLeave={() => setOver("")} onDrop={(e) => { e.preventDefault(); if (open) actions.move(held, gap); setHeld(""); setOver(""); }}>
        <button type="button" aria-label="Add a step here" onClick={() => actions.add(gap)}>+</button>
      </div>
    );
  };
  const line = (list: readonly Step[], parent: string | null, branch: Branch) => (
    <ol className={styles.line}>
      <li>{plus({ parent, branch, index: 0 })}</li>
      {list.map((s, i) => {
        const kind = STEP_TYPES[s.type], wrong = problems.get(s.id)?.length ?? 0, n = passed(s.id);
        return (
          <li key={s.id}>
            {/* A real button can't be dragged in Firefox. */}
            <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); actions.pick(s.id); } }} className={styles.card} data-type={s.type} aria-pressed={picked === s.id} data-wrong={(strict && wrong > 0) || undefined} data-held={held === s.id || undefined}
              draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", s.id); setHeld(s.id); }} onDragEnd={() => { setHeld(""); setOver(""); }} onClick={() => actions.pick(s.id)}>
              <PixelIcon name={kind.icon} /><span><b>{kind.name}</b><span dir="auto">{lineOf(s, nameOf)}</span></span>
              {wrong > 0 && <i className={styles.wrong}>{strict ? "Fix" : "To do"}</i>}{n > 0 && <i className={styles.passed}>{n}</i>}
            </div>
            {kind.branches && (
              <div className={styles.fork}>
                {(["yes", "no"] as const).map((b, k) => <div key={b}><p>{kind.branches![k]}{n > 0 && ` (${passed(s.id, b)})`}</p>{line(s[b] ?? [], s.id, b)}</div>)}
              </div>
            )}
            {plus({ parent, branch, index: i + 1 })}
          </li>
        );
      })}
    </ol>
  );
  const start = TRIGGERS[trigger.type], unready = problems.get("trigger")?.length;
  return (
    <div className={styles.flow} style={{ zoom }}>
      <button type="button" className={styles.card} data-type="trigger" aria-pressed={picked === "trigger"} data-wrong={(strict && !!unready) || undefined} onClick={() => actions.pick("trigger")}>
        <PixelIcon name={start.icon} /><span><b>{start.name}</b><span dir="auto">{triggerLine(trigger, nameOf)}</span></span>{!!unready && <i className={styles.wrong}>{strict ? "Fix" : "To do"}</i>}
      </button>
      {line(steps, null, "yes")}
      <p className={styles.finish}><PixelIcon name="flag" />End</p>
    </div>
  );
}
