import type { Field } from "@/cms/fields";
import { localize, type Lang } from "./lang";

type Json = Record<string, unknown>;
/** English text → its Arabic. Kept by the text itself, not by its place, so moving or removing a picture never mixes captions up. */
export type Dictionary = Readonly<Record<string, string>>;

const CAPTIONS = ["alt", "title", "text", "label"];
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Rebuilds an entry with every piece of visible writing, and every address, passed through a function. */
function walk(fields: readonly Field[], data: Json, say: (text: string, field: Field) => string, go: (href: string) => string): Json {
  const picture = (f: Field, v: unknown): unknown => (isObject(v) ? { ...v, ...Object.fromEntries(CAPTIONS.flatMap((k) => (typeof v[k] === "string" && v[k] ? [[k, say(v[k], f)]] : []))), ...(typeof v.href === "string" && { href: go(v.href) }) } : v);
  const one = (f: Field, v: unknown): unknown => {
    if (f.kind === "url") return typeof v === "string" ? go(v) : v;
    if (f.asIs) return v;
    switch (f.kind) {
      case "text": case "long": case "markdown": return typeof v === "string" && v.trim() ? say(v, f) : v;
      case "lines": return Array.isArray(v) ? v.map((x) => (typeof x === "string" && x.trim() ? say(x, f) : x)) : v;
      case "image": return picture(f, v);
      case "images": case "videos": return Array.isArray(v) ? v.map((x) => picture(f, x)) : v;
      case "items": return Array.isArray(v) ? v.map((x) => (isObject(x) ? walk(f.fields, x, say, go) : x)) : v;
      default: return v;
    }
  };
  return { ...data, ...Object.fromEntries(fields.filter((f) => f.name in data).map((f) => [f.name, one(f, data[f.name])])) };
}

/** Everything in an entry that a visitor reads, once each, with the field it belongs to. */
export function writing(fields: readonly Field[], data: unknown): { text: string; field: Field }[] {
  const found = new Map<string, Field>();
  if (isObject(data)) walk(fields, data, (text, field) => { if (!found.has(text)) found.set(text, field); return text; }, (h) => h);
  return [...found].map(([text, field]) => ({ text, field }));
}

/** An entry in Arabic. What isn’t translated yet stays in English rather than disappearing. */
export function translate(fields: readonly Field[], data: Json, own: unknown, shared: Dictionary, lang: Lang): Json {
  const mine = isObject(own) ? own : {};
  return walk(fields, data, (text) => { const t = mine[text]; return (typeof t === "string" && t.trim()) || shared[text] || text; }, (href) => localize(lang, href));
}
