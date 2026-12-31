import { plain, type Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { CONCEPTS } from "./concepts";

/** One page of the site, as the assistant knows it. */
export interface Doc {
  kind: "project" | "post" | "service" | "role" | "study" | "certificate" | "tools" | "interest" | "about" | "note";
  title: string;
  href: string;
  /** One line, for the list of everything. */
  brief: string;
  /** Everything it says. */
  text: string;
  /** Its title and line in the other language, so a question in Arabic finds a page by its English words too. */
  also?: string;
}

export type Knowledge = Awaited<ReturnType<typeof know>>;
const join = (parts: readonly (string | undefined)[], by = " ") => parts.filter((p) => p?.trim()).join(by);

/** Everything published on the site, in one language. It is read again for each question, so an edit in the studio is known at once. */
export async function know(lang: Lang) {
  const [here, there] = await Promise.all([read(lang), read(lang === "ar" ? "en" : "ar")]);
  // Both languages list the same entries in the same order.
  return { ...here, docs: here.docs.map((d, i): Doc => { const o = there.docs[i]; return o?.kind === d.kind && o.title + o.brief !== d.title + d.brief ? { ...d, also: `${o.title} ${o.brief}` } : d; }) };
}

async function read(lang: Lang) {
  const { projects, issues, profile, services, frame } = content(lang);
  const [settings, me, all, posts, offers, roles, education, certificates, tools, interests] = await Promise.all([
    profile.settings(), frame.assistant(), projects.all(), issues.all(), services.all(), profile.roles(), profile.education(), profile.certificates(), profile.tools(), profile.interests(),
  ]);
  const docs: Doc[] = [
    ...offers.map((s): Doc => ({ kind: "service", title: s.title, href: `/services#${s.slug}`, brief: s.text, text: join([s.text, ...s.how.map((h) => `${h.title}: ${h.text}`), ...s.includes, s.proof.length ? `Projects that show it: ${s.proof.map((p) => `${p.title} (/work/${p.slug})`).join(", ")}` : ""], "\n") })),
    ...all.map((p): Doc => ({ kind: "project", title: p.title, href: `/work/${p.slug}`, brief: `${join([p.kind, p.year && `(${p.year})`])}. ${p.summary}`, text: join([p.kind, p.year, p.summary, p.question, ...p.did, p.outcome, p.stack.length ? `Made with: ${p.stack.join(", ")}` : "", ...p.story.map((s) => `${s.title}: ${s.text}`), ...p.shots.map((s) => join([s.title, s.text], ": "))], "\n") })),
    ...posts.map((p): Doc => ({ kind: "post", title: p.title, href: `/pov/${p.slug}`, brief: join([p.titleEn, p.topic && `(${p.topic})`]), text: join([p.titleEn, p.topic, p.excerpt, p.body], "\n") })),
    ...roles.map((r): Doc => ({ kind: "role", title: `${r.title}, ${r.place}`, href: "/about", brief: join([r.when, r.did], ". "), text: join([r.when, r.did], "\n") })),
    ...education.map((e): Doc => ({ kind: "study", title: e.title, href: "/about", brief: join([e.place, e.when], ", "), text: join([e.place, e.when], ", ") })),
    ...certificates.map((c): Doc => ({ kind: "certificate", title: c.title, href: "/about#certifications", brief: join([c.issuer, c.when], ", "), text: join([c.issuer, c.when, c.topic], ", ") })),
    ...tools.map((t): Doc => ({ kind: "tools", title: t.title, href: "/tools", brief: t.tools.join(", "), text: t.tools.join(", ") })),
    ...interests.map((i): Doc => ({ kind: "interest", title: i.title, href: "/life", brief: i.story, text: i.story })),
    { kind: "about", title: settings.name, href: "/about", brief: settings.tagline, text: join([settings.jobTitle, settings.location, settings.now, settings.languages, settings.storyTitle, settings.story], "\n") },
    ...me.notes.map((n): Doc => ({ kind: "note", title: "", href: "/about", brief: n, text: n })),
  ];
  const outside = [settings.booking, settings.linkedin, settings.github, settings.instagram, settings.blog, settings.newsletterLink, `mailto:${settings.email}`];
  const links = new Set([...docs.map((d) => d.href), "/", "/about", "/services", "/work", "/creative", "/gallery", "/life", "/tools", "/pov", ...outside].filter(Boolean).map(tidy));
  /** What she chose to show first on the home page. */
  const first = all.filter((p) => p.featured).slice(0, 3).flatMap((p) => docs.filter((d) => d.href === `/work/${p.slug}`));
  return { settings, me, docs, links, first };
}

/** One spelling per address, so two ways of writing the same one are equal. */
export function tidy(href: string): string {
  let h = href.trim();
  try { h = decodeURI(h); } catch {}
  return h.startsWith("/") ? plain(h).replace(/(.)\/$/, "$1") : h.replace(/\/$/, "");
}

const SMALL = new Set("a about an and any are as at be been by can could did do does for from give had has have he her hers him his how i im in is it its know like make me more most my of on one or our out please s she show so some tell than that the their them there these they this to us want was we were what when where which who why will with work worked worof would you your في من على عن الى إلى هل ما ماذا هي هو مع عند كان كانت ايه إيه ازاي إزاي انا أنا عايز عايزة عاوز اريد أريد وروف التي الذي هذا هذه او أو ان أن لي لها عمل اعمال عملت شغل عندها عنده حاجه شيء قبل كده ده دي اللي فيه اكتر فين مين منين تاني يا".split(" "));
/** Words as they are compared: no accents, one spelling of alef and taa marbuta, no "the", no plural s. */
export function terms(text: string): string[] {
  return (text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u065f\u0640’']/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").match(/[\p{L}\p{N}+#]+/gu) ?? [])
    .filter((w) => !SMALL.has(w)).map((w) => w.replace(/^(?:وال|بال|لل|ال)(?=.{3})/, "").replace(/(?<=[a-z]{3})(?:ies)$/, "y").replace(/(?<=[a-z]{3}[^s])s$/, "")).filter((w) => w.length > 1 && !SMALL.has(w));
}

/** What each word of a question weighs. Its close relatives weigh half: someone who asks about "kids" also means "children". */
export function weigh(question: string, share = 1, into = new Map<string, number>()): Map<string, number> {
  const add = (w: string, n: number) => into.set(w, Math.max(into.get(w) ?? 0, n));
  const asked = new Set(terms(question));
  for (const w of asked) add(w, share);
  for (const group of FAMILIES) if ([...group].some((w) => asked.has(w))) for (const w of group) add(w, share / 2);
  return into;
}
const FAMILIES = CONCEPTS.map((words) => new Set(terms(words)));

/** A question, or the words it is made of with the weight of each. */
export type Asked = string | ReadonlyMap<string, number>;
const seen = new WeakMap<Doc, { title: Set<string>; brief: Set<string>; text: Set<string> }>();
const wordsOf = (d: Doc) => { let w = seen.get(d); if (!w) seen.set(d, w = { title: new Set(terms(d.title)), brief: new Set(terms(`${d.brief} ${d.also ?? ""}`)), text: new Set(terms(d.text)) }); return w; };

/** The pages closest to what was asked, best first. A rare word counts for more, and a word in the title counts most. */
export function find(docs: readonly Doc[], question: Asked, most: number): Doc[] {
  const asked = [...(typeof question === "string" ? weigh(question) : question)];
  if (!asked.length) return [];
  const read = docs.map((d) => ({ d, ...wordsOf(d) }));
  const rare = new Map(asked.map(([w]) => [w, Math.log(1 + docs.length / (1 + read.filter((r) => r.text.has(w) || r.brief.has(w) || r.title.has(w)).length))]));
  return read.flatMap(({ d, title, brief, text }) => {
    let score = 0, met = 0, direct = false;
    for (const [w, share] of asked) {
      const place = title.has(w) ? 4 : brief.has(w) ? 2.5 : text.has(w) ? 1 : 0;
      if (!place) continue;
      met += share; direct ||= place > 1;
      score += rare.get(w)! * share * place;
    }
    // One shared word in a long text is chance. Two, or one in what the page is about, is a match.
    return direct || met >= Math.min(2, asked.length) ? [{ d, score }] : [];
  }).filter((r) => r.score > 1.5).sort((a, b) => b.score - a.score).slice(0, most).map((r) => r.d);
}

/** The parts of a page that speak to the question, in their own order. The first line always stays: it says what the page is. */
export function passages(d: Doc, asked: ReadonlyMap<string, number>, longest: number): string {
  if (d.text.length <= longest) return d.text;
  const lines = d.text.split(/\n+/).filter((l) => l.trim());
  const ranked = lines.map((line, i) => ({ line, i, score: i < 2 ? Infinity : terms(line).reduce((n, w) => n + (asked.get(w) ?? 0), 0) / Math.sqrt(20 + line.length) })).sort((a, b) => b.score - a.score || a.i - b.i);
  const kept: typeof ranked = [];
  let size = 0;
  for (const r of ranked) { const line = r.line.slice(0, 900); if (size + line.length > longest) continue; kept.push({ ...r, line }); size += line.length; }
  return kept.sort((a, b) => a.i - b.i).map((r) => r.line).join("\n");
}
