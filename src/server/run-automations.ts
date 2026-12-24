import { createHash, createHmac } from "node:crypto";
import { site } from "@/content/site";
import { decide, fill, lastDue, local, mapOf, webAddress, type Facts, type Options, type Person, type Place, type Step, type Trigger } from "@/domain/automation";
import { composeEmail, escapeHtml, personalise } from "@/features/newsletter/email";
import type { Mailer, Sent } from "./mailer";

export interface Run {
  id: string;
  automation: string;
  name: string;
  step: string | null;
  context: Record<string, unknown> & { waiting?: string; since?: string; post?: { title?: string; slug?: string; excerpt?: string; elsewhere?: string }; tag?: string };
  steps: Step[];
  options: Options;
  person: Person & { id: string; token: string; status: string };
  facts: Facts;
}
export type Change = Partial<{ step: string | null; due: string; outcome: string; context: Run["context"]; end: boolean; as: "done" | "stopped"; reason: string; tag: string; untag: string; start: string; unsubscribe: boolean }>;

/** What running automations needs from the database. */
export interface Stage {
  clocks(): Promise<readonly { id: string; trigger: Trigger; turned_on_at: string; last_fired: string | null }[]>;
  fire(automation: string, moment: string, today: string): Promise<number>;
  claim(howMany: number): Promise<readonly Run[]>;
  email(run: string, step: string, links: readonly string[]): Promise<{ id: string; status: string }>;
  emailed(delivery: string, result: "sent" | "failed", problem: string): Promise<void>;
  move(run: string, from: string | null, change: Change): Promise<boolean>;
}
export interface World {
  stage: Stage;
  mail: Mailer;
  /** Where "Tell me" messages go. */
  owner: { name: string; email: string };
  now(): Date;
  chance(): number;
  post(url: string, body: unknown): Promise<string>;
}

const HOUR = 36e5;
const later = (now: Date, ms: number) => new Date(now.getTime() + ms).toISOString();

/** Takes every step that is due, until nothing is left or time is short. */
export async function runDue(world: World, budget = 40_000): Promise<number> {
  const stop = Date.now() + budget;
  const now = world.now();
  for (const c of await world.stage.clocks()) {
    const due = lastDue(c.trigger, now, new Date(c.turned_on_at));
    if (due && (!c.last_fired || new Date(c.last_fired) < due)) { const l = local(due); await world.stage.fire(c.id, due.toISOString(), `${l.y}-${String(l.m).padStart(2, "0")}-${String(l.d).padStart(2, "0")}`); }
  }
  let taken = 0;
  while (Date.now() < stop) {
    const runs = await world.stage.claim(10);
    if (!runs.length) break;
    taken += runs.length;
    for (let i = 0; i < runs.length; i += 3) {
      const answers = await Promise.all(runs.slice(i, i + 3).map((r) => advance(r, world)));
      // A limit or a setup problem is the same for everybody. The rest come back by themselves in a few minutes.
      if (answers.includes("halt")) return taken;
    }
  }
  return taken;
}

/** Moves one person as far as they can go right now. */
export async function advance(run: Run, world: World): Promise<"ok" | "halt"> {
  const { stage } = world;
  const map = mapOf(run.steps), facts = { ...run.facts }, person = { ...run.person, tags: [...run.person.tags] };
  let at = run.step, context = run.context;
  for (let i = 0; i < 40; i++) {
    const place = at ? map.get(at) : undefined;
    if (!place) { await stage.move(run.id, at, { end: true, as: at ? "stopped" : "done", reason: at ? "Its step was removed" : "" }); return "ok"; }
    const now = world.now(), { step } = place;
    const move = decide(place, { person, facts, now, options: run.options, waiting: context.waiting, since: context.since, chance: world.chance() });
    if (move.do === "end") { await stage.move(run.id, at, { end: true, outcome: "end" }); return "ok"; }
    if (move.do === "later") { await stage.move(run.id, at, { due: move.until.toISOString() }); return "ok"; }
    if (move.do === "listen") { await stage.move(run.id, at, { due: move.until.toISOString(), context: { ...context, waiting: step.id, since: context.waiting === step.id ? context.since : now.toISOString() } }); return "ok"; }

    const change: Change = move.do === "act" ? { outcome: "done" } : { outcome: move.outcome };
    if (move.do === "act") {
      const done = await act(step, run, person, context, world);
      if (done === "gone") { await stage.move(run.id, at, { end: true, as: "stopped", reason: "Their address doesn’t work", outcome: "failed" }); return "ok"; }
      if (typeof done === "object" && "wait" in done) { await stage.move(run.id, at, { due: later(now, done.wait), reason: done.why }); return done.halt ? "halt" : "ok"; }
      if (typeof done === "object") Object.assign(change, done);
      if (step.type === "email") { facts.opened = facts.clicked = false; facts.received++; }
      if (step.type === "tag") person.tags.push(step.tag!.trim().toLowerCase());
      if (step.type === "untag") person.tags = person.tags.filter((t) => t !== step.tag!.trim().toLowerCase());
    }
    if (context.waiting) { const { waiting: _w, since: _s, ...rest } = context; void _w; void _s; context = rest; change.context = rest; }
    if (move.do === "sleep") change.due = move.until.toISOString();
    if (move.to && step.type !== "unsubscribe") change.step = move.to;
    else change.end = true;
    if (!(await stage.move(run.id, at, { ...change, reason: "" })) || change.end || change.due) return "ok";
    at = move.to;
  }
  await stage.move(run.id, at, { due: later(world.now(), 6e4) });
  return "ok";
}

type Done = Change | "gone" | { wait: number; why: string; halt?: boolean };
const blocked = (s: Exclude<Sent, { ok: true }>): Done => ({ wait: s.why === "setup" ? 6 * HOUR : HOUR, why: s.message, halt: true });

export function knownTo(context: Run["context"], email: string): Record<string, string> {
  const { post } = context;
  return { email, tag: context.tag ?? "", ...(post && { "post.title": post.title ?? "", "post.excerpt": post.excerpt ?? "", "post.link": post.elsewhere || `${site.url}/pov/${encodeURI(post.slug ?? "")}` }) };
}

/** An automation's email, with what the run knows already in it. */
export function emailOf(step: Step, known: Record<string, string>, track = true) {
  const html = step.format === "html", safe = html ? Object.fromEntries(Object.entries(known).map(([k, v]) => [k, escapeHtml(v)])) : known;
  const issue = { slug: "", subject: fill(step.subject ?? "", known), preheader: fill(step.preheader ?? "", known), lang: step.lang ?? "ar", format: step.format ?? "text", body: fill(step.body ?? "", safe), on_site: false } as const;
  return { subject: issue.subject, ...composeEmail(issue, site.url, { track }) };
}

async function act(step: Step, run: Run, person: Run["person"], context: Run["context"], { stage, mail, owner, post }: World): Promise<Done> {
  switch (step.type) {
    case "email": {
      const email = emailOf(step, knownTo(context, person.email));
      const delivery = await stage.email(run.id, step.id, email.links);
      if (delivery.status === "sent") return { outcome: "sent" };
      const reader = { delivery: delivery.id, token: person.token, name: person.name };
      const sent = await mail.send({ key: delivery.id, to: person.email, name: person.name, subject: personalise(email.subject, reader, false), html: personalise(email.html, reader, true), text: personalise(email.text, reader, false), unsubscribe: `${site.url}/api/unsubscribe?r=${person.token}&d=${delivery.id}` });
      if (sent.ok) { await stage.emailed(delivery.id, "sent", ""); return { outcome: "sent" }; }
      if (sent.why !== "address") return blocked(sent);
      await stage.emailed(delivery.id, "failed", sent.message);
      return "gone";
    }
    case "notify": {
      const text = personalise(fill(step.text ?? "", knownTo(context, person.email)), { delivery: "", token: "", name: person.name || person.email }, false);
      const sent = await mail.send({ key: `${run.id}-${step.id}`, to: owner.email, subject: `[${run.name || "Automation"}] ${text.split("\n")[0]!.slice(0, 120)}`, text: `${text}\n\n${person.name} ${person.email}`, html: `<p style="font:16px/1.7 Tahoma,Arial,sans-serif;white-space:pre-wrap">${escapeHtml(text)}</p><p style="font:14px Tahoma,Arial,sans-serif;color:#4b5866">${escapeHtml(`${person.name} ${person.email}`.trim())}</p>` });
      return sent.ok || sent.why === "address" ? { outcome: sent.ok ? "sent" : "failed" } : blocked(sent);
    }
    case "webhook": {
      if (!webAddress(step.url)) return { outcome: "failed" };
      return { outcome: await post(step.url!, { automation: run.name, email: person.email, name: person.name, tags: person.tags, joined: person.created_at, ...(context.post && { post: context.post }) }) };
    }
    case "tag": return { tag: step.tag! };
    case "untag": return { untag: step.tag! };
    case "start": return { start: step.automation! };
    case "unsubscribe": return { unsubscribe: true, end: true };
    default: return {};
  }
}

/** The key that proves to the database that this is the connected site. It comes from the one secret the site already has. */
export const runnerKey = (secret: string) => createHmac("sha256", secret).update("worofs-pov automations").digest("hex");
export const fingerprint = (key: string) => createHash("sha256").update(key).digest("hex");
export type { Place };
