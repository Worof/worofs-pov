import type { Lang } from "./lang";
import { TEXT, type PlainKey, type PluralBase, type Rewrites, type TextKey } from "./text";

type Topic = "ai" | "data" | "marketing" | "creative" | "engineering";
type Counted = Exclude<PluralBase, "levels" | "sides">;
type Numbered = "issue" | "level" | "cleared" | "loading" | "stillLoading";
type Titled = "verifyNamed" | "certificateNamed" | "subject" | "plainIdea";
type Made = Numbered | Titled | "on" | "postPart" | "certificatesText";

export type Words = Readonly<Record<Exclude<PlainKey, Made | `${string}.${string}`>, string>> &
  Readonly<Record<Counted, (n: number) => string>> & Readonly<Record<Numbered, (n: number | string) => string>> & Readonly<Record<Titled, (title: string) => string>> &
  { readonly topics: Readonly<Record<Topic, string>>; readonly certificatesText: (levels: number, side: number) => string; readonly on: (host: string) => string; readonly postPart: (host: string) => string };

const fill = (text: string, slots: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, slot: string) => String(slots[slot] ?? all));

/** 1, 2, a few or many: Arabic counts in four ways, English in two. */
const form = (lang: Lang, n: number) => (n === 1 ? "one" : lang === "en" ? "many" : n === 2 ? "two" : n % 100 >= 3 && n % 100 <= 10 ? "few" : "many");

function build(lang: Lang, rewrites: Rewrites): Words {
  const say = (key: TextKey) => rewrites[key]?.trim() || TEXT[lang][key]!;
  const count = (key: PluralBase) => (n: number) => fill(say(`${key}.${form(lang, n)}` as TextKey), { n });
  const slot = (key: TextKey, name: string) => (value: string | number) => fill(say(key), { [name]: value });
  const plain = Object.fromEntries(Object.keys(TEXT[lang]).filter((k) => !k.includes(".")).map((k) => [k, say(k as TextKey)]));
  return {
    ...plain,
    ...Object.fromEntries((["allCoding", "allCreative", "shown", "seePieces"] satisfies Counted[]).map((k) => [k, count(k)])),
    ...Object.fromEntries((["issue", "level", "cleared", "loading", "stillLoading"] satisfies Numbered[]).map((k) => [k, slot(k, "n")])),
    ...Object.fromEntries((["verifyNamed", "certificateNamed", "subject", "plainIdea"] satisfies Titled[]).map((k) => [k, slot(k, "t")])),
    on: slot("on", "host"),
    postPart: slot("postPart", "host"),
    topics: Object.fromEntries((["ai", "data", "marketing", "creative", "engineering"] satisfies Topic[]).map((k) => [k, say(`topics.${k}`)])),
    certificatesText: (levels: number, side: number) => fill(say("certificatesText"), { levels: count("levels")(levels), side: side ? count("sides")(side) : "" }),
  } as unknown as Words;
}

const none: Rewrites = {};
const plain = { en: build("en", none), ar: build("ar", none) };
/** The site’s small texts in one language, with anything rewritten in the studio. */
export const words = (lang: Lang, rewrites?: Rewrites): Words => (rewrites && Object.keys(rewrites).length ? build(lang, rewrites) : plain[lang]);
