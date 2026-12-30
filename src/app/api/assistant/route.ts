import { readDraft, readTurns, type Piece } from "@/domain/assistant";
import { isLang } from "@/i18n/lang";
import { isArabic } from "@/lib/text";
import { content } from "@/repositories";
import { focus } from "@/server/assistant/focus";
import { know } from "@/server/assistant/knowledge";
import { LetterGate } from "@/server/assistant/letter";
import { LinkGate } from "@/server/assistant/links";
import { brief, canThink, think } from "@/server/assistant/model";
import { answerPlainly, reflex } from "@/server/assistant/plain";

export const maxDuration = 30;

/** Enough for a real conversation. The count is kept by each running copy of the site, so it slows a flood rather than stopping it. */
const MINUTE = 60_000, PER_MINUTE = 10, PER_DAY = 100;
const seen = new Map<string, number[]>();
function tooMany(who: string, now = Date.now()): boolean {
  if (seen.size > 5000) seen.clear();
  const times = (seen.get(who) ?? []).filter((t) => now - t < 1440 * MINUTE);
  if (times.length >= PER_DAY || times.filter((t) => now - t < MINUTE).length >= PER_MINUTE) return true;
  seen.set(who, [...times, now]);
  return false;
}

/** "The draft is below", in either language. */
const PROMISE = /\bdraft\b[^.\n]{0,40}\bbelow\b|\bbelow\b[^.\n]{0,40}\bdraft\b|مسود[ةه]/i;

/** Good answers to the ready-made questions, kept for an hour. Only those: nothing a visitor typed is ever kept. */
const ready = new Map<string, { at: number; pieces: Piece[] }>();

/** The chat calls this as it opens, so the site is awake and the content read before the first question. */
export async function GET() {
  await Promise.all([know("en"), know("ar")]).catch(() => {});
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

/** Answers a visitor, one JSON line at a time. Conversations are not kept anywhere. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== request.headers.get("host")) return new Response(null, { status: 403 });
  const body = await request.text();
  if (body.length > 60_000) return new Response(null, { status: 413 });
  let data: unknown;
  try { data = JSON.parse(body); } catch { return new Response(null, { status: 400 }); }
  const turns = readTurns(data);
  const page = String((data as { lang?: unknown } | null)?.lang);
  if (!turns || !isLang(page)) return new Response(null, { status: 400 });
  if (tooMany(request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "someone")) return new Response(null, { status: 429 });

  const question = turns.at(-1)!.text;
  // The facts are given in the language of the question, whatever the page.
  const lang = isArabic(question) ? "ar" : /[a-z]/i.test(question) ? "en" : page;
  const [knowledge, t] = await Promise.all([know(lang), content(lang).frame.words()]);
  if (knowledge.me.hidden) return new Response(null, { status: 404 });

  async function* pieces(): AsyncGenerator<Piece> {
    const quick = reflex(knowledge, question, t);
    if (quick) return yield* quick;
    let spoken = false;
    if (canThink()) {
      // An edit in the studio changes the facts, and with them the key.
      const seen = turns!.length === 1 && knowledge.me.questions.includes(question) ? `${page}\n${question}\n${JSON.stringify(knowledge.docs).length}\n${JSON.stringify(knowledge.settings)}` : "";
      const kept = ready.get(seen);
      if (kept && Date.now() - kept.at < 60 * MINUTE) return yield* kept.pieces;
      let answer = "";
      const pieces: Piece[] = [], began = performance.now(), look = focus(knowledge, turns!);
      const gate = new LinkGate(knowledge.links), letters = new LetterGate();
      const cards: Piece[] = [];
      try {
        for await (const said of think(brief(knowledge, turns!, page as "en" | "ar", look), look, request.signal)) {
          if ("text" in said) {
            const text = gate.push(letters.push(said.text));
            if (!text || (!spoken && !text.trim())) continue;
            if (!spoken) console.info(`assistant: ${look.expert}, first words after ${Math.round(performance.now() - began)} ms`);
            spoken = true;
            pieces.push({ text });
            yield { text };
            continue;
          }
          const brought = (said.input as { answer?: unknown } | null)?.answer;
          if (!answer && typeof brought === "string") answer = brought.trim().slice(0, 1500);
          if (said.tool === "offer_call" && knowledge.settings.booking) cards.push({ call: true });
          else if (said.tool === "write_email") { const draft = readDraft(said.input, turns!); cards.push({ draft: { ...draft, message: draft.message || question } }); }
        }
        const { text: held, letter } = letters.end();
        const rest = gate.push(held + (spoken || held.trim() ? "" : answer)) + gate.end();
        if (letter && !cards.some((c) => "draft" in c)) cards.unshift({ draft: readDraft(letter, turns!) });
        // A promise is kept: the visitor's own words stand in for the draft that never came.
        if (PROMISE.test(pieces.map((p) => ("text" in p ? p.text : "")).join("") + rest) && !cards.some((c) => "draft" in c)) cards.unshift({ draft: readDraft({ message: question }, turns!) });
        if (rest) { spoken = true; pieces.push({ text: rest }); yield { text: rest }; }
        if (seen && spoken) ready.set(seen, { at: Date.now(), pieces: [...pieces, ...cards] });
      } catch (e) {
        if (request.signal.aborted) return;
        console.error("The assistant answered without a model:", e);
      }
      if (!spoken && cards.length) { spoken = true; yield { text: cards.some((c) => "draft" in c) ? t.plainDraft : t.plainCall }; }
      yield* cards.filter((c, i) => cards.findIndex((o) => Object.keys(o)[0] === Object.keys(c)[0]) === i);
    }
    if (!spoken) yield* answerPlainly(knowledge, question, t);
  }

  const lines = pieces(), encoder = new TextEncoder();
  return new Response(new ReadableStream<Uint8Array>({
    async pull(to) { const { done, value } = await lines.next(); if (done) to.close(); else to.enqueue(encoder.encode(`${JSON.stringify(value)}\n`)); },
    async cancel() { await lines.return(undefined); },
  }), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store, no-transform" } });
}
