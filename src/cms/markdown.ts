import { safeUrl } from "./clean";

/** A small, closed Markdown. It produces data, never HTML, so nothing typed in the studio can run as code. */
export type Inline =
  | { type: "text" | "code"; text: string }
  | { type: "strong" | "em"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

export type Block =
  | { type: "p" | "h2" | "h3" | "quote"; children: Inline[] }
  | { type: "ul" | "ol" | "flow"; items: Inline[][] }
  | { type: "image"; src: string; alt: string }
  | { type: "copy"; text: string }
  | { type: "rule" };

const INLINE = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/;

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let rest = s;
  for (let m = INLINE.exec(rest); m; m = INLINE.exec(rest)) {
    if (m.index) out.push({ type: "text", text: rest.slice(0, m.index) });
    const [all, strong, em, code, label, href] = m;
    const url = safeUrl(href);
    if (strong) out.push({ type: "strong", children: parseInline(strong) });
    else if (em) out.push({ type: "em", children: parseInline(em) });
    else if (code) out.push({ type: "code", text: code });
    else if (label && url) out.push({ type: "link", href: url, children: parseInline(label) });
    else out.push({ type: "text", text: label ?? all });
    rest = rest.slice(m.index + all.length);
  }
  if (rest) out.push({ type: "text", text: rest });
  return out;
}

const LINE: readonly [RegExp, "h2" | "h3" | "quote" | "ul" | "ol"][] = [[/^###\s+/, "h3"], [/^##?\s+/, "h2"], [/^>\s?/, "quote"], [/^[-*•]\s+/, "ul"], [/^[\d٠-٩]+[.)]\s+/, "ol"]];

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r/g, "").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", children: parseInline(para.join("\n")) });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) { flush(); continue; }
    // :::flow … ::: draws its lines as a row of connected steps.
    if (line === ":::flow") {
      flush();
      const items: Inline[][] = [];
      while (++i < lines.length && lines[i]!.trim() !== ":::") if (lines[i]!.trim()) items.push(parseInline(lines[i]!.trim()));
      if (items.length) blocks.push({ type: "flow", items });
      continue;
    }
    // ``` … ``` is text to copy, kept exactly as written.
    if (line.startsWith("```")) {
      flush();
      const text: string[] = [];
      while (++i < lines.length && lines[i]!.trim() !== "```") text.push(lines[i]!);
      if (text.join("").trim()) blocks.push({ type: "copy", text: text.join("\n") });
      continue;
    }
    const picture = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line);
    if (picture) {
      flush();
      const src = safeUrl(picture[2]);
      if (src) blocks.push({ type: "image", src, alt: picture[1]! });
      continue;
    }
    if (/^---+$/.test(line)) { flush(); blocks.push({ type: "rule" }); continue; }
    const rule = LINE.find(([re]) => re.test(line));
    if (!rule) { para.push(line); continue; }
    flush();
    const [re, type] = rule, children = parseInline(line.replace(re, "")), last = blocks.at(-1);
    if (type === "ul" || type === "ol") {
      const joins = last?.type === type && LINE.some(([r, t]) => t === type && r.test(lines[i - 1]?.trim() ?? ""));
      if (joins) last.items.push(children);
      else blocks.push({ type, items: [children] });
    } else blocks.push({ type, children });
  }
  flush();
  return blocks;
}
