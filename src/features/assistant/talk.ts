import type { Draft, Piece, Turn } from "@/domain/assistant";
import type { Lang } from "@/i18n/lang";

/** A turn as it is shown, with the cards that belong to it. */
export interface Shown extends Turn {
  draft?: Draft;
  sent?: boolean;
  call?: boolean;
}

const KEY = "pov-assistant";
/** The conversation lives in this browser tab, so it survives a change of page and is gone when the tab closes. */
export function recall(): Shown[] {
  try { const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as unknown; return Array.isArray(kept) ? (kept as Shown[]) : []; } catch { return []; }
}
export function keep(turns: readonly Shown[]) {
  try { sessionStorage.setItem(KEY, JSON.stringify(turns)); } catch { /* storage is blocked: the conversation lasts until the page is left */ }
}

/** Asks the assistant and hands over each piece as it arrives. */
export async function ask(turns: readonly Shown[], lang: Lang, onPiece: (piece: Piece) => void, signal: AbortSignal): Promise<"ok" | "failed" | "too many"> {
  let any = false;
  try {
    const res = await fetch("/api/assistant", { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, turns: turns.map(({ from, text }) => ({ from, text })) }) });
    if (res.status === 429) return "too many";
    if (!res.ok || !res.body) return "failed";
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let rest = "";
    for (;;) {
      const { done, value } = await reader.read();
      const lines = (rest + (value ?? "")).split("\n");
      rest = done ? "" : lines.pop()!;
      for (const line of lines) if (line.trim()) { onPiece(JSON.parse(line) as Piece); any = true; }
      if (done) return any ? "ok" : "failed";
    }
  } catch {
    return any ? "ok" : "failed";
  }
}
