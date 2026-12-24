export interface Subscriber {
  id: string;
  email: string;
  name: string;
  status: "active" | "unsubscribed";
  /** The page they subscribed from, or "import". */
  page: string;
  created_at: string;
  unsubscribed_at: string | null;
  tags: readonly string[];
}

export interface NewContact {
  email: string;
  name: string;
  status: Subscriber["status"];
}

/** The same rule the database applies, so a typo is caught before it is sent. */
export function readEmail(value: unknown): string | null {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>".]{2,}$/.test(email) ? email : null;
}

/** A leading = + - or @ is defused, or a spreadsheet would run it as a formula. */
export const csv = (rows: readonly (readonly (string | number)[])[]) =>
  rows.map((row) => row.map((v) => { const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; }).join(",")).join("\r\n");

export const toCsv = (people: readonly Subscriber[]) =>
  csv([["email", "name", "status", "subscribed", "from", "tags"], ...people.map((p) => [p.email, p.name, p.status, p.created_at.slice(0, 10), p.page, p.tags.join(", ")])]);

/** "VIP, reader" as the database keeps it. */
export const readTags = (text: string) => [...new Set(text.toLowerCase().split(/[,،]/).map((t) => t.trim().slice(0, 40)).filter(Boolean))].slice(0, 50);

/** Reads CSV as spreadsheets and mailing tools write it: commas, semicolons or tabs, quotes, any line ending. */
export function readCsv(text: string): string[][] {
  const source = text.replace(/^\ufeff/, "");
  const first = source.split(/\r?\n/, 1)[0] ?? "";
  const mark = ([",", ";", "\t"] as const).reduce((best, m) => (first.split(m).length > first.split(best).length ? m : best), "," as "," | ";" | "\t");
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!, row = rows.at(-1)!;
    const add = (s: string) => { row[row.length - 1] = row.at(-1)! + s; };
    if (quoted) {
      if (c !== '"') add(c);
      else if (source[i + 1] === '"') { add('"'); i++; }
      else quoted = false;
    } else if (c === '"' && !row.at(-1)!.trim()) { quoted = true; row[row.length - 1] = ""; }
    else if (c === mark) row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") add(c);
  }
  return rows.map((r) => r.map((v) => v.trim())).filter((r) => r.some(Boolean));
}

const yes = /^(true|yes|1|y|x|unsubscribed|blacklisted|blocklisted|opted.?out)$/i;

/** Finds the contacts in a file or in pasted text. Works with Brevo, Mailchimp and Google exports, `Name <address>`, or a plain list. */
export function readContacts(text: string): { contacts: NewContact[]; unreadable: string[] } {
  const rows = readCsv(text);
  const head = (rows[0] ?? []).map((h) => h.toLowerCase().replace(/[^\p{L}]+/gu, ""));
  const at = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const email = head.findIndex((h, i) => /^(e?mail|emailaddress|emailvalue|subscriberemail|الإيميل|البريد)$/.test(h) || (/mail/.test(h) && !readEmail(rows[0]![i])));
  const contacts = new Map<string, NewContact>();
  const unreadable: string[] = [];
  const add = (address: string, name: string, left: boolean) => {
    const known = contacts.get(address);
    contacts.set(address, { email: address, name: (known?.name || name).slice(0, 120), status: left || known?.status === "unsubscribed" ? "unsubscribed" : "active" });
  };

  if (email >= 0) {
    const full = at("name", "fullname", "contactname", "الاسم"), first = at("firstname", "givenname", "prenom", "fname"), last = at("lastname", "familyname", "nom", "lname");
    const left = head.flatMap((h, i) => (/unsubscri|blacklist|blocklist|optout|^status$/.test(h) ? [i] : []));
    for (const row of rows.slice(1)) {
      const address = readEmail(row[email]);
      const name = full >= 0 ? row[full] : [row[first], row[last]].filter(Boolean).join(" ");
      if (address) add(address, name ?? "", left.some((i) => yes.test(row[i] ?? "")));
      else unreadable.push(row.filter(Boolean).join(", "));
    }
  } else {
    for (const line of text.replace(/^\ufeff/, "").split(/[\n;]+|(?<=@[^\s,;<>"]+>?)\s*,/).map((l) => l.trim()).filter(Boolean)) {
      const named = /^"?([^"<]*?)"?\s*<([^>]+)>$/.exec(line);
      const address = readEmail(named ? named[2] : line.replace(/^"|"$/g, ""));
      if (address) add(address, named?.[1] ?? "", false);
      else unreadable.push(line);
    }
  }
  return { contacts: [...contacts.values()], unreadable };
}
