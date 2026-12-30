const START = /^[\s*_#>-]*(?:(?:draft|e-?mail)(?: (?:e-?mail|message|draft))?(?: (?:to|for) worof)?\s*[*_]*:?[*_\s]*$|(?:here(?:’|')?s? (?:is )?(?:a|the|your) draft.*|subject|to|مسودة.*|الموضوع|إلى|الى)[*_]*\s*:)|^[\s*_#>-]*(?:draft e-?mail|email draft|مسودة)\b/i;
const RULE = /^\s*(?:\*\s*){3,}$|^\s*-{3,}\s*$/;

/** Small models sometimes write the email into their answer instead of asking for its card. This holds each line until it is clear what it is, and keeps the email out of the text. */
export class LetterGate {
  private line = "";
  private open = false;
  private letter: string | null = null;

  push(text: string): string {
    if (this.letter !== null) { this.letter += text; return ""; }
    let out = "", at = 0;
    for (const part of text.split(/(?<=\n)/)) {
      this.line += part;
      at += part.length;
      // The start of a line decides. Once it is ordinary writing, the rest flows through as it comes.
      if (this.open) out += part;
      else if (part.endsWith("\n") || this.line.length > 40) {
        if (START.test(this.line.trimEnd())) { this.letter = this.line + text.slice(at); this.line = ""; return out; }
        if (!RULE.test(this.line)) out += this.line;
        this.open = true;
      }
      if (part.endsWith("\n")) { this.line = ""; this.open = false; }
    }
    return out;
  }

  /** What was still held, and the email if there was one. */
  end(): { text: string; letter: { about: string; message: string } | null } {
    if (this.letter === null && !this.open && START.test(this.line.trimEnd())) { this.letter = this.line; this.line = ""; }
    const text = this.open || RULE.test(this.line) ? "" : this.line;
    if (this.letter === null) return { text, letter: null };
    const plain = this.letter.replace(/\*\*|__/g, "").split("\n").map((l) => l.trim());
    const about = plain.map((l) => /^(?:subject|الموضوع)\s*:\s*(.+)$/i.exec(l)?.[1]).find(Boolean) ?? "";
    const message = plain.filter((l) => !START.test(l) && !RULE.test(l) && !/^(hi|hello|dear) worof\W*$|^(best|kind|warm)?\s*(regards|wishes|thanks)?,?$|\[[^\]]*\]|^مرحبا وروف\W*$/i.test(l)).join("\n").trim();
    return { text, letter: message ? { about, message } : null };
  }
}
