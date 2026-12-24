import type { Sprite } from "@/components/ui/sprites";
import { clean } from "@/cms/clean";
import type { Field } from "@/cms/fields";
import { KNOWN, everyStep, fill, type Rule, type Step, type Trigger, type TriggerType } from "@/domain/automation";
import { issueProblems, withoutNames } from "@/features/newsletter/email";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAYS = DAYS.map((label, i) => ({ value: String(i), label }));
export const TIMES = Array.from({ length: 48 }, (_, i) => { const v = `${String(i >> 1).padStart(2, "0")}:${i % 2 ? "30" : "00"}`; return { value: v, label: v }; });
const UNITS = ["minutes", "hours", "days", "weeks"].map((v) => ({ value: v, label: v }));
const n = (label: string): Field => ({ name: "n", label, kind: "number" });
const unit: Field = { name: "unit", label: "Unit", kind: "select", options: UNITS };
const time = (label = "Time in Cairo"): Field => ({ name: "time", label, kind: "select", options: TIMES });
const tag = (label: string, help?: string): Field => ({ name: "tag", label, kind: "text", help });

export interface Kind {
  name: string;
  about: string;
  icon: Sprite;
  fields: readonly Field[];
  /** What a new one starts with. */
  start?: Partial<Step>;
  branches?: readonly [yes: string, no: string];
}

const RULES: Record<Rule["what"], string> = { opened: "opened the last email", clicked: "clicked in the last email", tag: "has the tag", named: "has a name", page: "signed up on a page with", email: "has an address with", age: "joined at least … days ago", reads: "opens at least … % of emails", received: "got at least … emails" };

export const STEP_TYPES: Record<Step["type"], Kind> = {
  email: { name: "Send an email", about: "Written here or your own HTML", icon: "letter", start: { lang: "ar", format: "text" }, fields: [
    { name: "subject", label: "Subject", kind: "text", required: true, help: "{{name|friend}} becomes the reader’s name. After a new post you can also use {{post.title}}, {{post.link}} and {{post.excerpt}}." },
    { name: "preheader", label: "Preview line", kind: "text" },
    { name: "lang", label: "Language", kind: "select", options: [{ value: "ar", label: "Arabic" }, { value: "en", label: "English" }] },
    { name: "format", label: "Design", kind: "select", options: [{ value: "text", label: "Written here" }, { value: "html", label: "HTML code or file" }] },
  ] },
  wait: { name: "Wait", about: "Some hours, days or weeks", icon: "hourglass", start: { n: 2, unit: "days" }, fields: [n("How long"), unit] },
  until: { name: "Wait until a time", about: "The next Monday at 10:00, say", icon: "sun", start: { time: "10:00", day: "" }, fields: [{ name: "day", label: "Day", kind: "select", options: [{ value: "", label: "Any day" }, ...WEEKDAYS] }, time()] },
  listen: { name: "Wait for a reaction", about: "Goes on as soon as they open or click", icon: "eye", start: { event: "opened", n: 3, unit: "days" }, branches: ["They did", "They didn’t"], fields: [{ name: "event", label: "Wait until they", kind: "select", options: [{ value: "opened", label: "open the last email" }, { value: "clicked", label: "click in the last email" }] }, n("For at most"), unit] },
  if: { name: "If… or else", about: "Two paths, by what you know", icon: "branch", start: { match: "all", rules: [] }, branches: ["Yes", "No"], fields: [
    { name: "match", label: "Take the Yes path when", kind: "select", options: [{ value: "all", label: "all of these are true" }, { value: "any", label: "any of these is true" }] },
    { name: "rules", label: "Conditions", kind: "items", itemName: "condition", fields: [
      { name: "is", label: "The person", kind: "select", options: [{ value: "yes", label: "matches this" }, { value: "no", label: "does not match this" }] },
      { name: "what", label: "Condition", kind: "select", options: Object.entries(RULES).map(([value, label]) => ({ value, label })) },
      { name: "value", label: "Value", kind: "text", help: "The tag, the words or the number. Not needed for opened, clicked and has a name." },
    ] },
  ] },
  split: { name: "Split by chance", about: "Try two versions", icon: "dice", start: { percent: 50 }, branches: ["Path A", "Path B"], fields: [{ name: "percent", label: "Percent on path A", kind: "number", help: "The rest take path B." }] },
  tag: { name: "Add a tag", about: "Sort people into groups", icon: "tag", fields: [tag("Tag", "One word or a few, such as reader.")] },
  untag: { name: "Remove a tag", about: "Take someone out of a group", icon: "scissors", fields: [tag("Tag")] },
  notify: { name: "Tell me", about: "An email to you", icon: "bell", fields: [{ name: "text", label: "What it says", kind: "long", required: true, help: "{{name}} and {{email}} say who it is about." }] },
  webhook: { name: "Tell another app", about: "Sends the details to Zapier, Make or Google Sheets", icon: "link", fields: [{ name: "url", label: "Webhook address", kind: "text", help: "Starts with https://. It gets the person’s email, name and tags as JSON." }] },
  start: { name: "Start another automation", about: "Join two workflows", icon: "bolt", fields: [{ name: "automation", label: "Automation", kind: "ref", to: "automation", required: true }] },
  unsubscribe: { name: "Unsubscribe them", about: "No more emails, and it ends here", icon: "ghost", fields: [] },
  end: { name: "Stop here", about: "Nothing after this runs for them", icon: "flag", fields: [] },
};
export const GROUPS: readonly [string, readonly Step["type"][]][] = [["Talk to them", ["email"]], ["Take your time", ["wait", "until", "listen"]], ["Choose a path", ["if", "split"]], ["Keep things in order", ["tag", "untag", "start", "unsubscribe", "end"]], ["Tell someone", ["notify", "webhook"]]];

const audience = tag("Only people with this tag", "Leave it empty for everyone.");
const issue: Field = { name: "issue", label: "Which issue", kind: "ref", to: "issue" };
const days = (label: string): Field => ({ name: "days", label, kind: "number" });
export const TRIGGERS: Record<TriggerType, { name: string; icon: Sprite; fields: readonly Field[]; start?: Partial<Trigger> }> = {
  subscribed: { name: "Someone subscribes on the site", icon: "heart", fields: [{ name: "page", label: "Only from pages that start with", kind: "text", help: "Such as /pov. Leave it empty for the whole site." }] },
  added: { name: "You add or import someone", icon: "crew", fields: [] },
  tagged: { name: "Someone gets a tag", icon: "tag", fields: [tag("Tag")] },
  opened: { name: "Someone opens an issue", icon: "eye", fields: [issue] },
  clicked: { name: "Someone clicks a link", icon: "pointer", fields: [issue, { name: "url", label: "Only links that contain", kind: "text", help: "Such as /work. Leave it empty for any link." }] },
  unopened: { name: "Someone didn’t open an issue", icon: "bell", fields: [issue, days("After how many days"), time("Check every day at")], start: { days: 3, time: "10:00" } },
  quiet: { name: "Someone has gone quiet", icon: "moon", fields: [days("No opening for how many days"), audience, time("Check every day at")], start: { days: 60, time: "10:00" } },
  post: { name: "You publish a blog post", icon: "book", fields: [] },
  date: { name: "A date you choose", icon: "flag", fields: [{ name: "at", label: "Date and time in Cairo", kind: "moment" }, audience] },
  repeat: { name: "Every day, week or month", icon: "sun", fields: [{ name: "every", label: "Every", kind: "select", options: ["day", "week", "month"].map((v) => ({ value: v, label: v })) }, { name: "day", label: "Weekday, for weekly", kind: "select", options: WEEKDAYS }, { name: "date", label: "Day of the month, for monthly", kind: "number" }, time(), audience], start: { every: "week", day: "0", date: 1, time: "10:00" } },
  anniversary: { name: "The day they joined, every year", icon: "star", fields: [time(), audience], start: { time: "10:00" } },
  unsubscribed: { name: "Someone unsubscribes", icon: "ghost", fields: [] },
  manual: { name: "Only when you add people yourself", icon: "me", fields: [] },
};
export const OPTION_FIELDS: readonly Field[] = [
  { name: "again", label: "Let the same person go through it again", kind: "toggle", help: "Otherwise once each. Posts, repeats and anniversaries always start again." },
  { name: "from", label: "Send emails from", kind: "select", options: TIMES }, { name: "to", label: "until", kind: "select", options: TIMES, help: "In Cairo time. The same time twice means any hour." },
  { name: "off", label: "Never send on", kind: "refs", to: "weekday" },
];

/** A step with every field its type has, and none it hasn't. */
export function tidy(step: Step): Step {
  const kind = STEP_TYPES[step.type];
  return { id: step.id, type: step.type, ...clean(kind.fields, { ...kind.start, ...step }), ...(step.type === "email" && { body: step.body ?? "" }), ...(kind.branches && { yes: (step.yes ?? []).map(tidy), no: (step.no ?? []).map(tidy) }) } as Step;
}
export const tidyTrigger = (t: Trigger): Trigger => ({ type: t.type, ...clean(TRIGGERS[t.type].fields, { ...TRIGGERS[t.type].start, ...t }) }) as Trigger;

const SAMPLE = Object.fromEntries(KNOWN.map((k) => [k, "https://example.com"]));
export const emailProblems = (s: Step) => issueProblems({ slug: "", subject: fill(s.subject ?? "", SAMPLE), preheader: fill(s.preheader ?? "", SAMPLE), lang: s.lang ?? "ar", format: s.format ?? "text", body: fill(s.body ?? "", SAMPLE), on_site: false });

const ruleText = (r: Rule) => (r.is === "no" ? "not: " : "") + (RULES[r.what].includes("…") ? RULES[r.what].replace("…", r.value || "…") : ["tag", "page", "email"].includes(r.what) ? `${RULES[r.what]} “${r.value}”` : RULES[r.what]);
/** What a card says under its name. */
export function lineOf(step: Step, nameOf: (id: string) => string): string {
  const s = tidy(step), long = `${s.n || 1} ${s.n === 1 ? s.unit!.slice(0, -1) : s.unit}`;
  switch (s.type) {
    case "email": return withoutNames(s.subject!) || "No subject yet";
    case "wait": return long;
    case "until": return `${s.day ? DAYS[Number(s.day)] : "The next day"}, ${s.time}`;
    case "listen": return `${s.event === "clicked" ? "A click" : "An opening"}, for ${long}`;
    case "if": return s.rules!.length ? s.rules!.map(ruleText).join(s.match === "any" ? " or " : " and ") : "No condition yet";
    case "split": return `${s.percent || 50}% and ${100 - (s.percent || 50)}%`;
    case "tag": case "untag": return s.tag || "No tag yet";
    case "notify": return s.text || "No message yet";
    case "webhook": return (s.url ?? "").replace(/^https:\/\//, "") || "No address yet";
    case "start": return s.automation ? nameOf(s.automation) : "Not chosen yet";
    default: return "";
  }
}
export function triggerLine(trigger: Trigger, nameOf: (id: string) => string): string {
  const t = tidyTrigger(trigger), who = t.tag ? `, for “${t.tag}”` : "";
  switch (t.type) {
    case "subscribed": return t.page ? `From ${t.page}` : "Anywhere on the site";
    case "tagged": return t.tag || "No tag yet";
    case "opened": return t.issue ? nameOf(t.issue) : "Any issue";
    case "clicked": return [t.issue ? nameOf(t.issue) : "Any issue", t.url].filter(Boolean).join(", ");
    case "unopened": return `${t.issue ? nameOf(t.issue) : "Any issue"}, after ${t.days} days`;
    case "quiet": return `${t.days} days without opening anything${who}`;
    case "date": return (t.at ? t.at.replace("T", " at ") : "No date yet") + who;
    case "repeat": return (t.every === "week" ? `Every ${DAYS[Number(t.day)]}` : t.every === "month" ? `On day ${t.date} of the month` : "Every day") + `, ${t.time}${who}`;
    case "anniversary": return `At ${t.time}${who}`;
    default: return "";
  }
}
export const countSteps = (steps: readonly Step[]) => everyStep(steps).length;
