"use client";
import { useMemo, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ZONE, rehearse, type Automation, type Scene } from "@/domain/automation";
import { readTags } from "@/domain/subscriber";
import shared from "../studio.module.css";
import { STEP_TYPES, lineOf } from "./step-types";
import styles from "./automation.module.css";

const when = (at: Date) => at.toLocaleString("en-GB", { timeZone: ZONE, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ended = ({ step, outcome }: Scene) => { const b = STEP_TYPES[step.type].branches; return b && (outcome === "yes" ? b[0] : outcome === "no" ? b[1] : ""); };

/** Plays the workflow for one imagined person. Nothing is sent. */
export function Rehearsal({ design, nameOf }: { design: Pick<Automation, "steps" | "options">; nameOf(id: string): string }) {
  const [does, setDoes] = useState<"nothing" | "opens" | "clicks">("opens");
  const [chance, setChance] = useState(0);
  const [tags, setTags] = useState("");
  const [name, setName] = useState("Mona");
  const [start] = useState(() => new Date());
  const scenes = useMemo(() => rehearse(design, { email: "mona@example.com", name, tags: readTags(tags), page: "/", created_at: start.toISOString() }, { opens: does !== "nothing", clicks: does === "clicks", chance }, start), [design, name, tags, does, chance, start]);
  return (
    <div className={styles.rehearsal}>
      <div className={shared.form}>
        <p>Imagine one person going through it, starting now. Nothing is sent.</p>
        <div className={shared.field}><label htmlFor="does">With your emails, they</label><select id="does" value={does} onChange={(e) => setDoes(e.target.value as typeof does)}><option value="opens">open them</option><option value="clicks">open and click</option><option value="nothing">do nothing</option></select></div>
        <div className={shared.field}><label htmlFor="chance">A split by chance sends them down</label><select id="chance" value={chance} onChange={(e) => setChance(Number(e.target.value))}><option value={0}>Path A</option><option value={0.9999}>Path B</option></select></div>
        <div className={shared.field}><label htmlFor="who">Their name</label><input id="who" value={name} dir="auto" onChange={(e) => setName(e.target.value)} /></div>
        <div className={shared.field}><label htmlFor="tags">Tags they have</label><input id="tags" value={tags} dir="auto" placeholder="vip, reader" onChange={(e) => setTags(e.target.value)} /></div>
      </div>
      {scenes.length === 0 ? <p>Add a step first.</p> : (
        <ol className={styles.scenes}>
          {scenes.map((s, i) => <li key={i} style={{ animationDelay: `${Math.min(i, 12) * 90}ms` }}><PixelIcon name={STEP_TYPES[s.step.type].icon} /><span><b>{STEP_TYPES[s.step.type].name}{ended(s) && `: ${ended(s)}`}</b><span dir="auto">{lineOf(s.step, nameOf)}</span></span><time dateTime={s.at.toISOString()}>{when(s.at)}</time></li>)}
        </ol>
      )}
    </div>
  );
}
