/** The kinds of field an entry can have. The studio draws a form from these; `clean` turns stored JSON back into safe values. */
interface Base {
  name: string;
  label: string;
  help?: string;
  required?: boolean;
  /** Names, dates and the like: the same in both languages. */
  asIs?: boolean;
}

export type Field =
  | (Base & { kind: "text" | "long" | "markdown" | "url" | "number" | "toggle" | "lines" | "image" | "images" | "videos" | "file" })
  | (Base & { kind: "select"; options: readonly Option[] })
  /** Points at entries of another type by slug. */
  | (Base & { kind: "ref" | "refs"; to: string })
  | (Base & { kind: "items"; fields: readonly Field[]; itemName: string });

export interface Option {
  value: string;
  label: string;
}

export interface EntryType {
  id: string;
  /** Plural, for the menu. */
  name: string;
  /** Singular, for buttons. */
  one: string;
  about: string;
  fields: readonly Field[];
  /** The address is part of a public link, so it can be edited. */
  addressed?: string;
  /** Exactly one of these exists. */
  single?: boolean;
  /** Entries are fixed by the design: their words change, but none are added or removed. */
  fixed?: boolean;
  /** Each entry is written in one language of its own, so there is nothing to translate. */
  oneLanguage?: boolean;
  /** Where a new entry goes in the order. */
  addTo?: "start" | "end";
}

export type EntryStatus = "draft" | "published";

/** What storage returns. `data` is untrusted JSON until it has been through `clean`. */
export interface Entry {
  type: string;
  slug: string;
  position: number;
  status: EntryStatus;
  data: unknown;
}
