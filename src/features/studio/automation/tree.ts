import type { Branch, Step } from "@/domain/automation";

/** A gap between steps: before number `index` of the main line, or of one branch of a step. */
export interface Gap { parent: string | null; branch: Branch; index: number }
export const gapKey = (g: Gap) => `${g.parent ?? "main"}/${g.branch}/${g.index}`;

export const newId = () => `s${crypto.randomUUID().slice(0, 8)}`;
const BRANCHES = ["yes", "no"] as const;
const inside = (s: Step, edit: (list: Step[]) => Step[]): Step => (s.yes || s.no ? { ...s, yes: edit(s.yes ?? []), no: edit(s.no ?? []) } : s);

export function findStep(steps: readonly Step[], id: string): Step | undefined {
  for (const s of steps) { const hit = s.id === id ? s : findStep([...(s.yes ?? []), ...(s.no ?? [])], id); if (hit) return hit; }
  return undefined;
}
export const updateStep = (steps: Step[], id: string, edit: (s: Step) => Step): Step[] => steps.map((s) => (s.id === id ? edit(s) : inside(s, (l) => updateStep(l, id, edit))));
export const removeStep = (steps: Step[], id: string): Step[] => steps.filter((s) => s.id !== id).map((s) => inside(s, (l) => removeStep(l, id)));

export function insertStep(steps: Step[], { parent, branch, index }: Gap, step: Step): Step[] {
  if (parent === null) return [...steps.slice(0, index), step, ...steps.slice(index)];
  return updateStep(steps, parent, (s) => { const list = s[branch] ?? []; return { ...s, [branch]: [...list.slice(0, index), step, ...list.slice(index)] }; });
}
export function gapOf(steps: readonly Step[], id: string, parent: string | null = null, branch: Branch = "yes"): Gap | null {
  const index = steps.findIndex((s) => s.id === id);
  if (index >= 0) return { parent, branch, index };
  for (const s of steps) for (const b of BRANCHES) { const hit = gapOf(s[b] ?? [], id, s.id, b); if (hit) return hit; }
  return null;
}
/** Moves a step, with everything inside it, into a gap. A step can't go into its own branch. */
export function moveStep(steps: Step[], id: string, to: Gap): Step[] {
  const step = findStep(steps, id), from = gapOf(steps, id);
  if (!step || !from || (to.parent && (to.parent === id || findStep([step], to.parent)))) return steps;
  const same = from.parent === to.parent && from.branch === to.branch;
  return insertStep(removeStep(steps, id), same && to.index > from.index ? { ...to, index: to.index - 1 } : to, step);
}
export const copyStep = (s: Step): Step => ({ ...s, id: newId(), ...(s.yes && { yes: s.yes.map(copyStep) }), ...(s.no && { no: s.no.map(copyStep) }) });
