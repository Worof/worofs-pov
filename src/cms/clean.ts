import type { Field } from "./fields";

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const list = (v: unknown) => (Array.isArray(v) ? v : []);

/** Only addresses a link or an image may safely have. Anything else (such as `javascript:`) becomes empty. */
export function safeUrl(v: unknown): string {
  const url = text(v).trim();
  if (/^(https?:\/\/|mailto:)/i.test(url) || /^#/.test(url) || /^\/(?![/\\])/.test(url)) return url;
  return /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(url) ? `https://${url}` : "";
}

/** Only what was filled in, so a plain picture stays a plain picture. */
function caption(v: Json, fields: readonly string[]) {
  const href = safeUrl(v.href);
  return { ...Object.fromEntries(fields.flatMap((k) => (text(v[k]).trim() ? [[k, text(v[k])]] : []))), ...(href && { href }) };
}

function image(v: unknown) {
  if (!isObject(v)) return undefined;
  const src = safeUrl(v.src), width = Number(v.width), height = Number(v.height);
  return src && width > 0 && height > 0 ? { src, alt: text(v.alt), width, height, ...caption(v, ["title", "text", "label"]) } : undefined;
}

function clip(v: unknown) {
  if (!isObject(v)) return undefined;
  const src = safeUrl(v.src), width = Number(v.width), height = Number(v.height);
  return src && width > 0 && height > 0 ? { title: text(v.title), src, poster: safeUrl(v.poster), width, height, ...caption(v, ["text", "label"]) } : undefined;
}

function value(field: Field, v: unknown): unknown {
  switch (field.kind) {
    case "text": case "long": case "markdown": case "ref": return text(v);
    case "url": return safeUrl(v);
    case "number": return Number.isFinite(Number(v)) ? Number(v) : 0;
    case "toggle": return v === true;
    case "lines": case "refs": return list(v).map(text).filter((s) => s.trim());
    case "select": return field.options.some((o) => o.value === v) ? v : field.options[0]?.value;
    case "image": return image(v);
    case "images": return list(v).map(image).filter(Boolean);
    case "file": { const src = isObject(v) ? safeUrl(v.src) : ""; return src ? { src, name: text((v as Json).name) } : undefined; }
    case "videos": return list(v).map(clip).filter(Boolean);
    case "items": return list(v).filter(isObject).map((item) => clean(field.fields, item)).filter((item) => field.fields.every((f) => !f.required || !isEmpty(item[f.name])));
  }
}

const isEmpty = (v: unknown) => v === undefined || v === "" || (Array.isArray(v) && !v.length);

/** Stored JSON in, a complete object out: missing fields get defaults and wrong ones are dropped, so an odd entry can’t break a page. */
export function clean(fields: readonly Field[], data: unknown): Json {
  const from = isObject(data) ? data : {};
  return Object.fromEntries(fields.map((f) => [f.name, value(f, from[f.name])]));
}

/** What still has to be filled in before an entry can go live. */
export function problems(fields: readonly Field[], data: unknown): string[] {
  const done = clean(fields, data);
  const raw = isObject(data) ? data : {};
  return fields.flatMap((f) => {
    if (f.kind === "url" && text(raw[f.name]).trim() && !done[f.name]) return [`${f.label} isn’t a web address.`];
    if (f.kind === "items" && list(raw[f.name]).length !== list(done[f.name]).length) return [`${f.label}: one ${f.itemName} is missing something.`];
    return f.required && isEmpty(typeof done[f.name] === "string" ? (done[f.name] as string).trim() : done[f.name]) ? [`${f.label} is empty.`] : [];
  });
}

/** Turns a title into an address. Arabic letters are kept: they work in links. */
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u065f’']/g, "").normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 70);
