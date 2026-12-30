import type { Draft, Piece } from "@/domain/assistant";
import type { Words } from "@/i18n/words";
import { find, terms, type Doc, type Knowledge } from "./knowledge";

const link = (d: Doc) => `[${d.title}](${d.href})`;
const list = (docs: readonly Doc[]) => docs.map((d) => `- ${link(d)}${d.brief ? `: ${d.kind === "service" ? d.brief : short(d.brief)}` : ""}`).join("\n");
/** The site speaks as Worof and the assistant doesn’t, so her sentences are shown as hers. */
const quote = (s: string) => `> ${s.replace(/\s*\n+\s*/g, " ")}`;
/** The first sentence or so. */
const short = (s: string) => { const one = /^.{20,}?[.!?؟](?=\s|$)/.exec(s)?.[0] ?? s; return one.length > 170 ? `${one.slice(0, 165).replace(/\s+\S*$/, "")}…` : one; };

/** What a question is about, by the words people use for it. */
export const ABOUT = {
  call: /\b(call|meet(ing)?|book|appointment|calendly|zoom|talk to (her|worof))\b|مكالم|ميعاد|موعد|احجز|أحجز|اجتماع|اكلمها|أكلمها/i,
  write: /\b(contact|e-?mail|message|write to|reach|get in touch|hire (her|you|worof))\b|تواصل|اتواصل|ايميل|إيميل|بريد|رسال|راسل/i,
  money: /\b(price|pricing|cost|costs|rate|rates|salary|my budget|what budget|fee|fees|charge|how much)\b|سعر|أسعار|اسعار|تكلف|مرتب|راتب|بكام|ميزانيتي/i,
  open: /\b(available|availability|open to|notice period|relocat\w*|remote|full[- ]?time|part[- ]?time|freelance|start date|visa)\b|متاح|دوام|ريموت|عن بعد|فريلانس|تنتقل/i,
  hiring: /\b(hiring|(to|want to|need to) hire (a|an|someone)|recruit\w*|vacancy|candidate|position|interview|for (a|the|this) role)\b|توظيف|موظف|وظيفة|مقابلة|نبحث عن قائد/i,
  cv: /\b(cv|resume|résumé|experience(?! (with|in|on)\b)|career|(her|last|current|previous|past) jobs?|jobs|worked (at|for)|background|which companies)\b|سيرة|خبرة|خبرات|خبرتها|وظائف|شركات|اشتغلت (فين|مع)/i,
  study: /\b(degree|study|studied|education|university|graduat\w*|certificat\w*|courses?)\b|دراس|درست|جامع|شهاد|كورس|تخرج/i,
  skills: /\b(skills?|tools?|stack|tech(nolog\w+)?|software|good at)\b|مهارات|أدوات|ادوات|برامج|تقنيات/i,
  tongues: /\b(languages?|speak|arabic|english|french|german)\b|لغات|تتكلم|تتحدث|بتتكلم/i,
  offers: /\b(services?|offer|help (me|us|my|our|with)|can (she|you|worof) (do|help)|what does she do|hire)\b|خدمات|تساعد|تقدم|تعمل ايه|تفعل/i,
  who: /\b(who (is|are)|about (her|worof|you)|herself|introduce)\b|مين|من هي|عنها|عرفني|عرّفني/i,
  idea: /\b(i|we)( a|')?(m| am|re| are|ve| have)?\s+(need|want|looking|building|planning|thinking|trying|struggling|have|run|own|got)\b|\b(my|our) (\w+ )?(shop|store|brand|business|company|clinic|restaurant|school|app|idea|project|startup|team|website|product|customers|clients)\b|\b(we.?re|i.?m) (a|an|running|launching|opening)\b|عايز|عاوز|محتاج|أحتاج|احتاج|أريد|اريد|نحتاج|عندي|عندنا|فكرة|فكرتي|مشروعي|شركتي|متجري/i,
};

/** Without the marks that change a word’s spelling but not its meaning. */
export const bare = (question: string) => question.replace(/[\u064b-\u065f\u0640]/g, "").replace(/’/g, "'");

/** Answers without a language model: it finds what was asked about and says it in the site’s own words. Used when there is no key, or when no model answers. */
export function answerPlainly(k: Knowledge, question: string, t: Words): Piece[] {
  const { docs, settings: s, me } = k;
  const of = (kind: Doc["kind"]) => docs.filter((d) => d.kind === kind);
  const is = (about: keyof typeof ABOUT) => ABOUT[about].test(bare(question));
  const best = (kind: Doc["kind"]) => find(docs, question, docs.length).find((d) => d.kind === kind);
  const say = (...parts: string[]): Piece => ({ text: parts.filter(Boolean).join("\n\n") });
  const draft = (about = "", message = ""): Piece => ({ draft: { name: "", email: /[^@\s,;<>"]+@[^@\s,;<>"]+\.[a-z]{2,}/i.exec(question)?.[0] ?? "", about, message } satisfies Draft });
  const call = s.booking ? [{ call: true } satisfies Piece] : [];
  const near = find([...of("project"), ...of("service"), ...of("post")], question, 6);
  const note = best("note");

  if (note) return [say(note.text)];
  const lately = () => of("role").reverse().slice(0, 5).map((d) => `- **${d.title}**, ${d.brief.split(". ")[0]}`).join("\n");
  if (is("hiring")) return [say(quote(s.now), t.plainHiring, list(k.first), lately(), `[${t.plainMore}](/about)`), draft(), ...call];
  // A few words are a question. More than that, about themselves, is an idea.
  if (is("idea") && terms(question).length >= 4) {
    const service = near.find((d) => d.kind === "service") ?? best("service");
    const proof = near.filter((d) => d.kind === "project").slice(0, 2);
    return [say(service ? t.plainIdea(link(service)) : t.plainIdeaOpen, service ? quote(service.brief) : "", proof.length ? `${t.plainNear}\n${list(proof)}` : "", t.plainDraft), draft(service?.title, question), ...call];
  }
  if (terms(question).length <= 2 && /\b(an? (idea|project|problem|question))\b|فكرة|مشروع|مشكلة/i.test(question)) return [say(t.plainTell)];
  if (is("call") && call.length) return [say(t.plainCall), ...call];
  if (is("money")) return [say(t.plainMoney), draft(), ...call];
  if (is("open")) return [say(t.plainUnknown), draft("", question)];
  if (is("write")) return [say(t.plainWrite), draft()];
  if (is("study")) return [say(of("study").map((d) => `- ${d.title}, ${d.brief}`).join("\n"), `[${t.certifications}](/about)`)];
  if (is("skills")) return [say(of("tools").map((d) => `- **${d.title}**: ${d.brief}`).join("\n"), `[${t.plainMore}](/tools)`)];
  if (is("tongues")) return [say(quote(s.languages))];
  if (is("cv")) return [say(quote(s.now), lately(), `[${t.plainMore}](/about)`)];
  if (is("who")) return [say(quote(s.story.split("\n\n")[0]!), quote(s.now), `[${t.plainMore}](/about)`)];
  if (is("offers")) return [say(t.plainServices, list(of("service")), `[${t.plainMore}](/services)`)];
  // Asked about one thing by its name: that thing, not a list.
  const named = near.find((d) => terms(d.title).length > 0 && terms(d.title).every((w) => terms(question).includes(w)));
  if (named) return [say(`**${link(named)}**`, quote(named.brief))];
  if (near.length) return [say(t.plainNear, list(near.slice(0, 3)))];
  if (HELLO.test(question)) return [say(me.greeting)];
  return [say(t.plainUnknown), draft("", question.length > 12 ? question : "")];
}
const HELLO = /^\W*(hi|hey|hello|salam|good (morning|evening)|السلام|سلام|اهلا|أهلا|مرحبا|هاي|صباح|مساء)/i;

/** Some things need no thought, with or without a model: a hello, and "book a call". */
export function reflex(k: Knowledge, question: string, t: Words): Piece[] | null {
  const short = terms(question).length;
  if (short <= 1 && question.length < 25 && HELLO.test(question)) return [{ text: k.me.greeting }];
  return short <= 2 && k.settings.booking && question.length < 60 && /\b(book|schedule)\b.*\b(call|meeting)\b|(احجز|أحجز).*(مكالمة|ميعاد|موعد|اجتماع)/i.test(question) ? answerPlainly(k, question, t) : null;
}
