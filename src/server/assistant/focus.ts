import type { Turn } from "@/domain/assistant";
import { ABOUT, bare } from "./plain";
import { find, passages, tidy, terms, weigh, type Doc, type Knowledge } from "./knowledge";

/** Who should answer. Each expert gets its own instructions, its own facts and only as much thinking as the question needs. */
export type Expert = "quick" | "hiring" | "work" | "idea";
export interface Focus {
  expert: Expert;
  /** What to answer from, closest first. */
  facts: string;
  /** How much the model thinks before it speaks. */
  effort: "minimal" | "low";
  /** The lightest model starts, not the strongest. */
  light: boolean;
  /** Milliseconds a silent model gets before another one joins. An idea is worth a slightly longer wait for the strongest one. */
  patience: number;
}

const PLAN: Record<Expert, Pick<Focus, "effort" | "light" | "patience"> & { say: string }> = {
  quick: { effort: "minimal", light: true, patience: 1200, say: "This is a small question. Answer it in one or two sentences." },
  hiring: { effort: "low", light: false, patience: 1500, say: "This visitor is hiring. Say which part of her experience fits the role they named, with proof: a role, a project, a number from the facts. Say plainly what the facts don't show. If they haven't said what the role is, ask. Then offer an email or a call." },
  work: { effort: "minimal", light: false, patience: 1000, say: "This is about her work. Name the one or two closest projects or posts, what she did herself, and what came of it. If nothing below matches, say she hasn't shown that here, and name the nearest thing she has." },
  idea: { effort: "low", light: false, patience: 2000, say: "This visitor has an idea or a problem. Think it through before you answer: what is really in the way, which of her services fits, what she would look at first, and which project shows she can. Say that in their terms, about their case, not as a list of her services. Then ask one question if something important is missing, or write the email." },
};

const visitor = (turns: readonly Turn[]) => turns.filter((t) => t.from === "visitor").map((t) => t.text);

/** Fixed rules choose the expert, so choosing costs no time. A short follow-up stays with whoever was answering. */
export function route(turns: readonly Turn[]): Expert {
  const said = visitor(turns);
  for (const text of said.slice(-3).reverse()) {
    const q = bare(text), is = (about: keyof typeof ABOUT) => ABOUT[about].test(q);
    if (is("hiring") || is("cv")) return "hiring";
    if (is("idea") && terms(text).length >= 2) return "idea";
    if (PLACE.test(q)) return "quick";
    if (/^\W*(it|that|this|and|why|how come|more|tell me more|yes|no|ok|طيب|وده|ليه|اه|نعم|لا|أكتر|اكتر)(?![\p{L}\p{N}])/iu.test(q) || terms(text).length < 1 && !SMALL_TALK.test(q)) continue;
    return SMALL_TALK.test(q) || is("study") || is("tongues") || is("skills") || is("call") || is("write") || is("money") || is("open") ? "quick" : "work";
  }
  return "work";
}
const SMALL_TALK = /^\W*(hi|hey|hello|thanks?( you)?|great|cool|bye|good (morning|evening)|شكرا|شكرًا|سلام|السلام|أهلا|اهلا|مرحبا|هاي|تمام)/i;
const PLACE = /\bwhere (is|does) (she|worof|her)\b|\b(based|located|live|lives|city|country|time ?zone)\b|منين|فين (هي|ساكنة)|ساكنة|تعيش|من أين/i;

const listed = (docs: readonly Doc[], kind: Doc["kind"]) => docs.filter((d) => d.kind === kind).map((d) => `- ${d.title}: ${d.brief}`).join("\n");

/** Decides who answers and what they look at. The latest question counts most, earlier ones less, and a page the assistant just named stays in view. */
export function focus({ docs }: Knowledge, turns: readonly Turn[]): Focus {
  const expert = route(turns), said = visitor(turns);
  const asked = new Map<string, number>();
  weigh(said.at(-1) ?? "", 1, asked);
  weigh(said.slice(-3, -1).join(" "), 0.4, asked);
  const named = new Set([...(turns.filter((t) => t.from === "assistant").at(-1)?.text ?? "").matchAll(/\]\(([^)\s]+)\)/g)].map((m) => tidy(m[1]!)));
  const pages = docs.filter((d) => d.kind === "project" || d.kind === "service" || d.kind === "post");
  // A follow-up such as "how did she do that?" has few words of its own. The page it points at is the one just linked.
  const pointed = terms(said.at(-1) ?? "").length < 3 ? pages.filter((d) => named.has(tidy(d.href))).slice(0, 2) : [];
  const close = [...new Set([...pointed, ...find(pages, asked, 5)])].slice(0, expert === "quick" ? 2 : 4);
  if (expert === "idea" && !close.some((d) => d.kind === "service")) { const s = find(pages, asked, pages.length).find((d) => d.kind === "service"); if (s) close.push(s); }
  const room = expert === "quick" ? 700 : 1800;
  return {
    ...PLAN[expert], expert,
    facts: [
      PLAN[expert].say,
      (expert === "quick" || expert === "hiring") && `Education\n${listed(docs, "study")}\n\nCertificates\n${listed(docs, "certificate")}`,
      close.length && `The pages closest to the question\n${close.map((d) => `### ${d.title} (${d.href})\n${passages(d, asked, room)}`).join("\n\n")}`,
    ].filter(Boolean).join("\n\n"),
  };
}
