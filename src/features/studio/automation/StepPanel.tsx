"use client";
import { useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { Field } from "@/cms/fields";
import { site } from "@/content/site";
import type { Step, Trigger, TriggerType } from "@/domain/automation";
import type { NewsletterDraft } from "@/domain/newsletter";
import { forEveryone } from "@/features/newsletter/email";
import { Letter } from "@/features/newsletter/Letter";
import { Fields, type Tools } from "../fields";
import { HtmlInput, fileProblem } from "../newsletter/HtmlInput";
import { wordsOf, type Say } from "../newsletter/NewsletterDesk";
import shared from "../studio.module.css";
import type { AutomationStore } from "./automation-store";
import { STEP_TYPES, TRIGGERS } from "./step-types";
import styles from "./automation.module.css";

type Json = Record<string, unknown>;
const TEXT: Field = { name: "body", label: "Text", kind: "markdown", required: true };
const Wrong = ({ all }: { all: readonly string[] }) => all.length > 0 && <ul className={styles.todo}>{all.map((p) => <li key={p}>{p}</li>)}</ul>;

interface Props {
  step: Step;
  problems: readonly string[];
  store: AutomationStore;
  tools: Tools;
  say: Say;
  ready: boolean;
  onChange(edit: (s: Step) => Step): void;
  onMove(by: -1 | 1): void;
  onCopy(): void;
  onRemove(): void;
}

export function StepPanel({ step, problems, store, tools, say, ready, onChange, onMove, onCopy, onRemove }: Props) {
  const kind = STEP_TYPES[step.type];
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const change = (edit: (now: Json) => Json) => onChange((s) => edit(s as unknown as Json) as unknown as Step);
  const value = { ...kind.start, ...step } as unknown as Json;
  const draft: NewsletterDraft = { slug: "", subject: step.subject ?? "", preheader: step.preheader ?? "", lang: step.lang ?? "ar", format: step.format ?? "text", body: step.body ?? "", on_site: false };
  const open = async (file: File) => {
    const problem = fileProblem(file);
    if (problem) return say({ text: problem, bad: true });
    const body = await file.text();
    onChange((s) => ({ ...s, format: "html", body, subject: s.subject || new DOMParser().parseFromString(body, "text/html").title.trim() }));
  };
  return (
    <>
      <h2><PixelIcon name={kind.icon} />{kind.name}</h2>
      <p className={shared.help}>{kind.about}.</p>
      <Wrong all={problems} />
      <div className={shared.form}>
        <Fields fields={kind.fields} value={value} onChange={change} tools={tools} />
        {step.type === "email" && (
          <>
            {step.format === "html" ? (
              <>
                <label className={shared.picker}><input type="file" accept=".html,.htm,text/html" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void open(file); }} />Upload an HTML file</label>
                <HtmlInput draft={draft} onChange={(b) => onChange((s) => ({ ...s, body: typeof b === "function" ? b(s.body ?? "") : b }))} tools={tools} onFile={open} />
              </>
            ) : <Fields fields={[TEXT]} value={value} onChange={change} tools={tools} />}
            <div className={shared.tools}>
              {step.format !== "html" && <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview"}</button>}
              <button type="button" disabled={busy || !ready || problems.length > 0} title={ready ? undefined : "Connect Brevo first"} onClick={async () => { setBusy(true); try { say({ text: `A test is on its way to ${await store.test(step)}.` }); } catch (e) { say({ text: wordsOf(e), bad: true }); } setBusy(false); }}>{busy ? "Sending…" : "Send me a test"}</button>
            </div>
            {preview && step.format !== "html" && <div className={styles.preview}><Letter title="Preview of the email" html={forEveryone(draft, site.url)} /></div>}
          </>
        )}
      </div>
      <div className={`${shared.tools} ${styles.handles}`}><button type="button" onClick={() => onMove(-1)}>Move up</button><button type="button" onClick={() => onMove(1)}>Move down</button><button type="button" onClick={onCopy}>Duplicate</button><button type="button" onClick={onRemove}>Remove</button></div>
      {kind.branches && <p className={shared.help}>Both paths join again below. Removing this step removes what is inside its paths.</p>}
    </>
  );
}

export function TriggerPanel({ trigger, problems, tools, onChange }: { trigger: Trigger; problems: readonly string[]; tools: Tools; onChange(edit: (t: Trigger) => Trigger): void }) {
  const kind = TRIGGERS[trigger.type];
  return (
    <>
      <h2><PixelIcon name={kind.icon} />What starts it</h2>
      <Wrong all={problems} />
      <div className={shared.form}>
        <div className={shared.field}><label htmlFor="starts">It starts when</label>
          <select id="starts" value={trigger.type} onChange={(e) => { const type = e.target.value as TriggerType; onChange(() => ({ type, ...TRIGGERS[type].start })); }}>{(Object.keys(TRIGGERS) as TriggerType[]).map((t) => <option key={t} value={t}>{TRIGGERS[t].name}</option>)}</select>
        </div>
        <Fields fields={kind.fields} value={{ ...kind.start, ...trigger } as unknown as Json} onChange={(edit) => onChange((t) => edit(t as unknown as Json) as unknown as Trigger)} tools={tools} />
      </div>
    </>
  );
}
