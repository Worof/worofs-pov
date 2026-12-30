/** The assistant on every page: it answers from what the site says, and helps people reach Worof. */
export interface AssistantSettings {
  name: string;
  /** The words on the button that opens it. */
  button: string;
  greeting: string;
  /** Ready-made questions, shown before the first message. */
  questions: readonly string[];
  /** Facts that are nowhere else on the site, such as whether she is open to a full-time job. */
  notes: readonly string[];
  hidden: boolean;
}

/** An email the assistant wrote with a visitor. Nothing is sent until the visitor reads it and presses Send. */
export interface Draft {
  name: string;
  email: string;
  about: string;
  message: string;
}

export interface Turn {
  from: "visitor" | "assistant";
  text: string;
}

/** What travels to the page, one JSON line each. */
export type Piece = { text: string } | { draft: Draft } | { call: true };

export const LONGEST_QUESTION = 1500;

/** The end of a conversation, or null when there is nothing to answer. */
export function readTurns(data: unknown): Turn[] | null {
  const from = typeof data === "object" && data !== null ? (data as { turns?: unknown }).turns : null;
  if (!Array.isArray(from)) return null;
  const turns = from.slice(-12).flatMap((t: unknown): Turn[] => {
    const { from: who, text } = (typeof t === "object" && t !== null ? t : {}) as Record<string, unknown>;
    return (who === "visitor" || who === "assistant") && typeof text === "string" && text.trim() ? [{ from: who, text: text.trim().slice(0, who === "visitor" ? LONGEST_QUESTION : 3000) }] : [];
  });
  return turns.at(-1)?.from === "visitor" ? turns : null;
}

const line = (v: unknown, longest: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, longest) : "");

/** A name or an address is only filled in when the visitor typed it, so a model can’t make one up. */
export function readDraft(data: unknown, turns: readonly Turn[]): Draft {
  const from = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>;
  const said = turns.filter((t) => t.from === "visitor").map((t) => t.text).join("\n").toLowerCase();
  const typed = (v: string) => (v && said.includes(v.toLowerCase()) ? v : "");
  return { name: typed(line(from.name, 120)), email: typed(line(from.email, 254)), about: line(from.about, 200), message: typeof from.message === "string" ? from.message.trim().slice(0, 5000) : "" };
}
