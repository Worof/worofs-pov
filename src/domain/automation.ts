/** What an automation is, and how one person moves through it. Nothing here sends or saves: the runner and the studio's rehearsal both ask it what comes next. */

export type Unit = "minutes" | "hours" | "days" | "weeks";
export type Branch = "yes" | "no";

export interface Rule {
  what: "opened" | "clicked" | "tag" | "page" | "email" | "named" | "age" | "reads" | "received";
  is: "yes" | "no";
  value: string;
}

/** One step. Which of the fields matter depends on `type`; the studio's list of step types says which. */
export interface Step {
  id: string;
  type: "email" | "wait" | "until" | "listen" | "if" | "split" | "tag" | "untag" | "notify" | "webhook" | "start" | "unsubscribe" | "end";
  subject?: string;
  preheader?: string;
  lang?: "ar" | "en";
  format?: "text" | "html";
  body?: string;
  n?: number;
  unit?: Unit;
  day?: string;
  time?: string;
  event?: "opened" | "clicked";
  match?: "all" | "any";
  rules?: Rule[];
  percent?: number;
  tag?: string;
  text?: string;
  url?: string;
  automation?: string;
  yes?: Step[];
  no?: Step[];
}

export type TriggerType = "subscribed" | "added" | "tagged" | "opened" | "clicked" | "unopened" | "quiet" | "post" | "date" | "repeat" | "anniversary" | "unsubscribed" | "manual";
export interface Trigger {
  type: TriggerType;
  page?: string;
  tag?: string;
  issue?: string;
  url?: string;
  days?: number;
  at?: string;
  every?: "day" | "week" | "month";
  day?: string;
  date?: number;
  time?: string;
}
export interface Options {
  /** May the same person go through it more than once? */
  again?: boolean;
  /** Emails go out between these hours, in Cairo. Equal hours mean any time. */
  from?: string;
  to?: string;
  /** Days without emails: 0 is Sunday. */
  off?: string[];
}
export interface Automation {
  id: string;
  name: string;
  status: "draft" | "on" | "paused";
  trigger: Trigger;
  steps: Step[];
  options: Options;
  updated_at: string;
}

export interface Person {
  email: string;
  name: string;
  tags: readonly string[];
  page: string;
  created_at: string;
}
export interface Facts {
  /** About the last email this run sent. */
  opened: boolean;
  clicked: boolean;
  /** About every email this person ever got. */
  received: number;
  read: number;
}

export const ZONE = "Africa/Cairo";
const MS: Record<Unit, number> = { minutes: 6e4, hours: 36e5, days: 864e5, weeks: 6048e5 };
export const span = (s: Pick<Step, "n" | "unit">) => Math.max(1, Math.min(Number(s.n) || 1, 3650)) * MS[s.unit ?? "days"];

/* The calendar in Cairo ----------------------------------------------------------------------- */
interface Local { y: number; m: number; d: number; h: number; min: number; day: number }
export function local(at: Date): Local {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return { y: p.year!, m: p.month!, d: p.day!, h: p.hour!, min: p.minute!, day: new Date(Date.UTC(p.year!, p.month! - 1, p.day!)).getUTCDay() };
}
/** The moment a Cairo clock shows this. Days past the end of a month roll over, as in `Date`. */
export function moment(y: number, m: number, d: number, h: number, min: number): Date {
  const wanted = Date.UTC(y, m - 1, d, h, min);
  let at = wanted;
  for (let i = 0; i < 2; i++) { const l = local(new Date(at)); at += wanted - Date.UTC(l.y, l.m - 1, l.d, l.h, l.min); }
  return new Date(at);
}
const clock = (time = "09:00"): [number, number] => { const [h, m] = time.split(":").map(Number); return [Math.min(23, h || 0), Math.min(59, m || 0)]; };

/** The next time the clock shows `time`, on the given weekday if there is one. Always later than `now`. */
export function nextAt(now: Date, time?: string, day?: string): Date {
  const l = local(now), [h, m] = clock(time);
  for (let i = 0; ; i++) {
    const at = moment(l.y, l.m, l.d + i, h, m);
    if (at > now && (!day || local(at).day === Number(day))) return at;
  }
}
/** `now`, or the first moment after it when emails may go out. */
export function openHours(now: Date, { from = "00:00", to = "00:00", off = [] }: Options): Date {
  if (off.length >= 7) return now;
  const [fh, fm] = clock(from), [th, tm] = clock(to), start = fh * 60 + fm, end = th * 60 + tm;
  const fine = (at: Date) => { const l = local(at), t = l.h * 60 + l.min; return !off.includes(String(l.day)) && (start === end || (start < end ? t >= start && t < end : t >= start || t < end)); };
  let at = now;
  for (let i = 0; i < 9 && !fine(at); i++) { const next = nextAt(at, from); const midnight = nextAt(at, "00:00"); at = start === end || (start > end && midnight < next) ? midnight : next; }
  return at;
}

/** The latest moment a clock trigger was due, or null if there was none since it was turned on. */
export function lastDue(t: Trigger, now: Date, since: Date): Date | null {
  const l = local(now), [h, m] = clock(t.time);
  let at: Date | null = null;
  if (t.type === "date") {
    const p = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(t.at ?? "")?.slice(1).map(Number);
    at = p ? moment(p[0]!, p[1]!, p[2]!, p[3]!, p[4]!) : null;
  } else if (t.type === "repeat" && t.every === "month") {
    const wanted = Math.max(1, Math.min(Number(t.date) || 1, 31));
    // The 31st means the last day in a shorter month.
    const inMonth = (back: number) => moment(l.y, l.m - back, Math.min(wanted, new Date(Date.UTC(l.y, l.m - back, 0)).getUTCDate()), h, m);
    at = inMonth(0) <= now ? inMonth(0) : inMonth(1);
  } else {
    for (let i = 0; i < 8 && !at; i++) {
      const day = moment(l.y, l.m, l.d - i, h, m);
      if (day <= now && (t.type !== "repeat" || t.every !== "week" || local(day).day === Number(t.day ?? 0))) at = day;
    }
  }
  return at && at <= now && at >= since ? at : null;
}

/* The map ------------------------------------------------------------------------------------- */
export interface Place { step: Step; next: string | null; yes: string | null; no: string | null }

/** Every step with where it leads. A branch that runs out joins the steps after it. */
export function mapOf(steps: readonly Step[]): Map<string, Place> {
  const map = new Map<string, Place>();
  const walk = (list: readonly Step[], after: string | null) => list.forEach((step, i) => {
    const next = list[i + 1]?.id ?? after;
    map.set(step.id, { step, next, yes: step.yes?.[0]?.id ?? next, no: step.no?.[0]?.id ?? next });
    if (step.yes) walk(step.yes, next);
    if (step.no) walk(step.no, next);
  });
  walk(steps, null);
  return map;
}
export const everyStep = (steps: readonly Step[]): Step[] => steps.flatMap((s) => [s, ...everyStep(s.yes ?? []), ...everyStep(s.no ?? [])]);

/* One person, one step ------------------------------------------------------------------------ */
export interface Moment { person: Person; facts: Facts; now: Date; options: Options; waiting?: string; since?: string; chance: number }
export type Move =
  | { do: "go"; to: string | null; outcome: string }
  | { do: "sleep"; to: string | null; until: Date; outcome: string }
  /** Stay here until something happens or `until` passes. */
  | { do: "listen"; until: Date }
  /** Come back to this same step later: it's not a good hour for an email. */
  | { do: "later"; until: Date }
  | { do: "act"; to: string | null }
  | { do: "end" };

export function holds(rule: Rule, { person, facts, now }: Pick<Moment, "person" | "facts" | "now">): boolean {
  const value = (rule.value ?? "").trim().toLowerCase(), n = Number(value) || 0;
  const yes = {
    opened: () => facts.opened, clicked: () => facts.clicked, named: () => person.name.trim() !== "",
    tag: () => person.tags.includes(value), page: () => value !== "" && person.page.toLowerCase().includes(value), email: () => value !== "" && person.email.toLowerCase().includes(value),
    age: () => now.getTime() - Date.parse(person.created_at) >= n * 864e5,
    reads: () => facts.received > 0 && (facts.read / facts.received) * 100 >= n, received: () => facts.received >= n,
  }[rule.what]();
  return rule.is === "no" ? !yes : yes;
}

export function decide({ step, next, yes, no }: Place, m: Moment): Move {
  const branch = (which: Branch): Move => ({ do: "go", to: which === "yes" ? yes : no, outcome: which });
  switch (step.type) {
    case "end": return { do: "end" };
    case "wait": return { do: "sleep", to: next, until: new Date(m.now.getTime() + span(step)), outcome: "waited" };
    case "until": return { do: "sleep", to: next, until: nextAt(m.now, step.time, step.day), outcome: "waited" };
    case "listen": {
      if (step.event === "clicked" ? m.facts.clicked : m.facts.opened) return branch("yes");
      // The first time here starts the wait. Coming back early means something else happened, so the wait goes on.
      const until = new Date((m.waiting === step.id && m.since ? Date.parse(m.since) : m.now.getTime()) + span(step));
      return m.waiting === step.id && until <= m.now ? branch("no") : { do: "listen", until };
    }
    case "if": {
      const rules = step.rules ?? [];
      return branch(rules.length > 0 && (step.match === "any" ? rules.some((r) => holds(r, m)) : rules.every((r) => holds(r, m))) ? "yes" : "no");
    }
    case "split": return branch(m.chance * 100 < (Number(step.percent) || 50) ? "yes" : "no");
    case "email": { const at = openHours(m.now, m.options); if (at > m.now) return { do: "later", until: at }; return { do: "act", to: next }; }
    default: return { do: "act", to: next };
  }
}

/** Puts what the run knows into a text: {{post.title}}, {{post.link}}, {{post.excerpt}}, {{email}}, {{tag}}. {{name}} stays for later. */
export function fill(text: string, known: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-z.]+)\s*\}\}/gi, (all, key: string) => known[key.toLowerCase()] ?? all);
}
export const KNOWN = ["post.title", "post.link", "post.excerpt", "email", "tag"] as const;

/* Before it is turned on ---------------------------------------------------------------------- */
export const webAddress = (s = ""): boolean => {
  try {
    const { protocol, hostname, username } = new URL(s);
    return protocol === "https:" && !username && hostname.includes(".") && !/^[\d.]+$|[[\]:]|(^|\.)(localhost|local|internal|lan|home|arpa)$/i.test(hostname);
  } catch { return false; }
};

/** What has to be fixed, by step. The key "" is about the automation itself. */
export function problemsOf({ trigger: t, steps }: Pick<Automation, "trigger" | "steps">, checkEmail: (s: Step) => readonly string[], now = new Date()): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const say = (id: string, text: string) => out.set(id, [...(out.get(id) ?? []), text]);
  const all = everyStep(steps);
  if (!steps.length) say("", "Add at least one step.");
  if (t.type === "tagged" && !t.tag?.trim()) say("trigger", "Say which tag starts it.");
  if (t.type === "date" && !(lastDue(t, new Date(8.64e15 / 2), new Date(0)) && moment(...((t.at ?? "").split(/\D/).slice(0, 5).map(Number) as [number, number, number, number, number])) > now)) say("trigger", "Choose a date and time in the future.");
  all.forEach((s, i) => {
    if (s.type === "email") { checkEmail(s).forEach((p) => say(s.id, p)); if (t.type === "unsubscribed") say(s.id, "Someone who unsubscribed can’t get emails. Remove this step."); }
    if ((s.type === "tag" || s.type === "untag") && !s.tag?.trim()) say(s.id, "Say which tag.");
    if (s.type === "notify" && !s.text?.trim()) say(s.id, "Write what it should tell you.");
    if (s.type === "webhook" && !webAddress(s.url)) say(s.id, "Enter a public address that starts with https://.");
    if (s.type === "start" && !s.automation) say(s.id, "Choose which automation to start.");
    if (s.type === "if" && !s.rules?.length) say(s.id, "Add a condition.");
    if (s.type === "if" && s.rules?.some((r) => ["tag", "page", "email"].includes(r.what) && !r.value?.trim())) say(s.id, "One condition has no value.");
    const asks = s.type === "listen" || (s.type === "if" && s.rules?.some((r) => r.what === "opened" || r.what === "clicked"));
    if (asks && !all.slice(0, i).some((x) => x.type === "email")) say(s.id, "It asks about an email, but no email comes before it.");
  });
  return out;
}

/* A rehearsal --------------------------------------------------------------------------------- */
export interface Scene { step: Step; at: Date; outcome: string }
/** Walks one imagined person through it, so the owner can see who gets what, and when. */
export function rehearse(automation: Pick<Automation, "steps" | "options">, person: Person, does: { opens: boolean; clicks: boolean; chance: number }, start: Date): Scene[] {
  const map = mapOf(automation.steps), scenes: Scene[] = [], tags = new Set(person.tags);
  const facts: Facts = { opened: false, clicked: false, received: 0, read: 0 };
  let now = start, id: string | null = automation.steps[0]?.id ?? null;
  for (let i = 0; id && i < 200; i++) {
    const place: Place = map.get(id)!, { step } = place;
    const move = decide(place, { person: { ...person, tags: [...tags] }, facts, now, options: automation.options, chance: does.chance });
    if (move.do === "later") { now = move.until; continue; }
    if (move.do === "end") { scenes.push({ step, at: now, outcome: "end" }); break; }
    if (move.do === "listen") { // they do it an hour later, or never
      const yes = step.event === "clicked" ? does.clicks : does.opens || does.clicks;
      now = yes ? new Date(Math.min(now.getTime() + 36e5, move.until.getTime())) : move.until;
      if (yes) { facts.opened = true; if (step.event === "clicked") facts.clicked = true; }
      scenes.push({ step, at: now, outcome: yes ? "yes" : "no" });
      id = yes ? place.yes : place.no;
      continue;
    }
    scenes.push({ step, at: now, outcome: move.do === "act" ? "done" : move.outcome });
    if (move.do === "sleep") { now = move.until; if (facts.received && (does.opens || does.clicks)) { facts.opened = true; facts.clicked = does.clicks; } }
    if (step.type === "email") { facts.received++; facts.opened = false; facts.clicked = false; }
    if (step.type === "tag") tags.add((step.tag ?? "").trim().toLowerCase());
    if (step.type === "untag") tags.delete((step.tag ?? "").trim().toLowerCase());
    if (step.type === "unsubscribe") break;
    id = move.to;
  }
  return scenes;
}
