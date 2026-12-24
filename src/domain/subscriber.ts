export interface Subscriber {
  id: string;
  email: string;
  /** The page they subscribed from. */
  page: string;
  created_at: string;
}

/** The same rule the database applies, so a typo is caught before it is sent. */
export function readEmail(value: unknown): string | null {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>".]{2,}$/.test(email) ? email : null;
}

/** For a spreadsheet or a mailing tool. A leading = + - or @ is defused, or a spreadsheet would run it as a formula. */
export function toCsv(subscribers: readonly Subscriber[]): string {
  const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  return ["email,subscribed,page", ...subscribers.map((s) => [s.email, s.created_at.slice(0, 10), s.page].map(cell).join(","))].join("\r\n");
}
