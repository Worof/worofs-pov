/** A message from a visitor. */
export interface Letter {
  name: string;
  email: string;
  message: string;
  about: string;
}

const line = (v: unknown, longest: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, longest) : "");

/** A complete letter, or null when something needed is missing. */
export function readLetter(data: unknown): Letter | null {
  const from = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>;
  const letter = { name: line(from.name, 120), email: line(from.email, 254), about: line(from.about, 200), message: typeof from.message === "string" ? from.message.trim().slice(0, 5000) : "" };
  return letter.name && letter.message && /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>".]{2,}$/.test(letter.email) ? letter : null;
}
