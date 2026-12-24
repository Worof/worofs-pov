import { parseMarkdown, type Block, type Inline } from "@/cms/markdown";
import type { NewsletterDraft } from "@/domain/newsletter";

/** Everything here is plain text in, plain text out: the server sends it, the studio previews it, and tests read it. */

type Issue = Pick<NewsletterDraft, "slug" | "subject" | "preheader" | "lang" | "format" | "body" | "on_site">;
export interface Email {
  html: string;
  text: string;
  /** Every address the issue links to. The number of a link in an email is its place here. */
  links: string[];
}
export interface Reader {
  delivery: string;
  token: string;
  name: string;
}

const READER = "__READER__", DELIVERY = "__DELIVERY__";
const NAME = /\{\{\s*(?:name|contact\.(?:FIRSTNAME|PRENOM|NAME))\s*(?:\|\s*([^}]*?)\s*)?\}\}/gi;
const UNSUBSCRIBE = /\{\{\s*(?:unsubscribe|update_profile|unsubscribe_link|unsubscribe_url)\s*\}\}/gi;
const MIRROR = /\{\{\s*(?:mirror|web_link|view_in_browser)\s*\}\}/gi;
const FONT = "Tahoma,Arial,sans-serif";
const INK = "#101f31";

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unescapeHtml = (s: string) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const absolute = (href: string, site: string) => (href.startsWith("/") ? site + href : href.startsWith("#") ? site : href);

const WORDS = {
  ar: { browser: "افتح العدد في المتصفح", why: "وصلك الإيميل ده لأنك مشترك في نشرة Worof’s POV.", counts: "بعرف مين فتح العدد وضغط على إيه، عشان أكتب حاجة أنفع.", leave: "إلغاء الاشتراك", step: "←" },
  en: { browser: "Read it in your browser", why: "You’re getting this because you subscribed to Worof’s POV.", counts: "I can see whether an issue is opened and which links are used, so I know what helps.", leave: "Unsubscribe", step: "→" },
} as const;

const inline = (nodes: readonly Inline[], site: string): string => nodes.map((n) => {
  switch (n.type) {
    case "text": return escapeHtml(n.text).replace(/\n/g, "<br>");
    case "code": return `<code dir="ltr" style="font-family:Consolas,monospace;background:#efe9df;padding:1px 5px">${escapeHtml(n.text)}</code>`;
    case "strong": return `<strong>${inline(n.children, site)}</strong>`;
    case "em": return `<em>${inline(n.children, site)}</em>`;
    case "link": return `<a href="${escapeHtml(absolute(n.href, site))}" style="color:${INK};text-decoration:underline;text-decoration-color:#ff765e;font-weight:bold">${inline(n.children, site)}</a>`;
  }
}).join("");

function block(b: Block, site: string, lang: "ar" | "en"): string {
  const copy = `margin:0 0 18px;font:400 16px/1.9 ${FONT};color:${INK}`;
  const start = lang === "ar" ? "right" : "left";
  const items = (list: readonly Inline[][]) => list.map((i) => `<li style="margin:0 0 8px">${inline(i, site)}</li>`).join("");
  switch (b.type) {
    case "p": return `<p style="${copy}">${inline(b.children, site)}</p>`;
    case "h2": return `<h2 style="margin:32px 0 14px;padding-${start}:14px;border-${start}:5px solid #ff765e;font:700 21px/1.5 ${FONT};color:${INK}">${inline(b.children, site)}</h2>`;
    case "h3": return `<h3 style="margin:24px 0 10px;font:700 18px/1.5 ${FONT};color:${INK}">${inline(b.children, site)}</h3>`;
    case "quote": return `<p style="margin:26px 0;padding:18px 20px;background:#ffe0d8;font:700 18px/1.7 ${FONT};color:${INK}">${inline(b.children, site)}</p>`;
    case "ul": return `<ul style="${copy};padding-${start}:24px">${items(b.items)}</ul>`;
    case "ol": return `<ol style="${copy};padding-${start}:24px">${items(b.items)}</ol>`;
    case "flow": return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">${b.items.map((i, n) => `<tr><td width="30" valign="top" style="font:700 16px/1.9 ${FONT};color:#b63a24">${n ? WORDS[lang].step : "■"}</td><td style="padding:6px 0;border-bottom:1px solid #d8d2c6;font:400 16px/1.7 ${FONT};color:${INK}">${inline(i, site)}</td></tr>`).join("")}</table>`;
    case "image": return `<img src="${escapeHtml(absolute(b.src, site))}" alt="${escapeHtml(b.alt)}" width="552" style="display:block;width:100%;max-width:552px;height:auto;margin:0 0 18px;border:0">`;
    case "rule": return `<hr style="border:0;border-top:3px solid ${INK};margin:28px 0">`;
  }
}

const plain = (nodes: readonly Inline[], site: string): string => nodes.map((n) => ("text" in n ? n.text : n.type === "link" ? `${plain(n.children, site)} (${absolute(n.href, site)})` : plain(n.children, site))).join("");
const plainBlock = (b: Block, site: string): string => {
  switch (b.type) {
    case "image": return b.alt;
    case "rule": return "---";
    case "ul": case "flow": return b.items.map((i) => `- ${plain(i, site)}`).join("\n");
    case "ol": return b.items.map((i, n) => `${n + 1}. ${plain(i, site)}`).join("\n");
    default: return plain(b.children, site);
  }
};

const footer = (lang: "ar" | "en", unsubscribe: string) => {
  const w = WORDS[lang];
  return `<p dir="${lang === "ar" ? "rtl" : "ltr"}" style="margin:0;font:400 13px/1.8 ${FONT};color:#4b5866;text-align:center">${w.why} ${w.counts}<br><a href="${unsubscribe}" style="color:#4b5866;text-decoration:underline">${w.leave}</a></p>`;
};

function letter(issue: Issue, site: string, unsubscribe: string, mirror: string): string {
  const { lang } = issue, dir = lang === "ar" ? "rtl" : "ltr", w = WORDS[lang];
  // An issue may name its reader anywhere, so {{name}} goes through the Markdown untouched.
  return `<!doctype html>
<html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(issue.subject)}</title></head>
<body style="margin:0;padding:0;background:#f3f0e9">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(issue.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f0e9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:624px;background:#fffdf8;border:4px solid ${INK}">
<tr><td dir="ltr" style="background:${INK};padding:18px 28px;font:700 22px/1.2 'Courier New',monospace;color:#fffdf8">Worof’s <span style="background:#ff765e;color:${INK};padding:2px 8px">POV</span></td></tr>
<tr><td dir="${dir}" style="padding:32px 28px 14px;text-align:${lang === "ar" ? "right" : "left"}">
<h1 style="margin:0 0 ${issue.preheader ? 10 : 26}px;font:700 28px/1.4 ${FONT};color:${INK}">${escapeHtml(issue.subject)}</h1>
${issue.preheader ? `<p style="margin:0 0 26px;font:400 17px/1.8 ${FONT};color:#4b5866">${escapeHtml(issue.preheader)}</p>` : ""}
${parseMarkdown(issue.body).map((b) => block(b, site, lang)).join("\n")}
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:624px"><tr><td style="padding:22px 20px;text-align:center">
${issue.on_site ? `<p dir="${dir}" style="margin:0 0 10px;font:400 13px/1.8 ${FONT}"><a href="${mirror}" style="color:#4b5866">${w.browser}</a></p>` : ""}
${footer(lang, unsubscribe)}
</td></tr></table>
</td></tr></table></body></html>`;
}

/** The email everyone gets, with gaps where the reader's own details go. */
export function composeEmail(issue: Issue, site: string, { track = true } = {}): Email {
  const unsubscribe = `${site}/unsubscribe?r=${READER}&d=${DELIVERY}`;
  const mirror = issue.on_site ? `${site}/newsletter/${encodeURI(issue.slug)}` : `${site}/newsletter`;
  let html = issue.format === "html" ? issue.body.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "") : letter(issue, site, unsubscribe.replace("&", "&amp;"), mirror);
  if (issue.format === "html") {
    const own = html.search(UNSUBSCRIBE) >= 0;
    html = html.replace(UNSUBSCRIBE, unsubscribe.replace("&", "&amp;")).replace(MIRROR, mirror);
    // Every issue needs a way out, whoever designed it.
    if (!own) html = beforeEnd(html, `<div style="padding:20px">${footer(issue.lang, unsubscribe.replace("&", "&amp;"))}</div>`);
  }
  const links: string[] = [];
  html = html.replace(/(<a\b[^>]*?\shref\s*=\s*)(["'])(https?:\/\/[^"']+)\2/gi, (all, before: string, quote: string, raw: string) => {
    const url = unescapeHtml(raw);
    if (url.includes(READER) || !track) return all;
    let n = links.indexOf(url) + 1;
    if (!n) n = links.push(url);
    return `${before}${quote}${site}/api/mail/click/${DELIVERY}/${n}${quote}`;
  });
  if (track) html = beforeEnd(html, `<img src="${site}/api/mail/open/${DELIVERY}" width="1" height="1" alt="" style="display:block;border:0">`);

  const words = issue.format === "html"
    ? unescapeHtml(html.replace(/<(style|head|title)\b[\s\S]*?<\/\1\s*>/gi, "").replace(/<br\s*\/?>|<\/(p|h\d|li|tr|div)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ")).replace(/[ \t]+/g, " ").replace(/\s*\n\s*\n\s*/g, "\n\n").trim()
    : [issue.subject, issue.preheader, ...parseMarkdown(issue.body).map((b) => plainBlock(b, site))].filter(Boolean).join("\n\n");
  return { html, links, text: `${words}\n\n--\n${WORDS[issue.lang].leave}: ${unsubscribe}` };
}

const beforeEnd = (html: string, extra: string) => { const at = html.search(/<\/body\s*>/i); return at < 0 ? html + extra : html.slice(0, at) + extra + html.slice(at); };

/** Fills in the gaps for one person. */
export function personalise(content: string, reader: Reader, html: boolean): string {
  return content
    .replace(NAME, (_, other?: string) => { const name = reader.name.trim() || other || ""; return html ? escapeHtml(unescapeHtml(name)) : name; })
    .replaceAll(READER, reader.token).replaceAll(DELIVERY, reader.delivery);
}

/** How the issue looks to a visitor of the site, or in the studio: nobody's name, nobody's links. */
export function forEveryone(issue: Issue, site: string): string {
  const { html } = composeEmail(issue, site, { track: false });
  return personalise(html, { delivery: "", token: "", name: "" }, true)
    .replaceAll(`${site}/unsubscribe?r=&amp;d=`, `${site}/newsletter`)
    .replace(/<head\b[^>]*>/i, '$&<base target="_blank">');
}
/** The text of an issue without anyone's name in it. */
export const withoutNames = (text: string) => text.replace(NAME, (_, other?: string) => other ?? "");

/** What still stands between an issue and its readers. */
export function issueProblems(issue: Issue): string[] {
  const out: string[] = [];
  if (!issue.subject.trim()) out.push("The subject is empty.");
  if (!issue.body.trim()) out.push("The issue has no text yet.");
  if (issue.format === "html" && issue.body.trim() && !/<\w+[^>]*>/.test(issue.body)) out.push("This doesn’t look like HTML. Choose “Written here” if it is plain text.");
  if (issue.format === "html") {
    const local = [...new Set([...issue.body.matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1]!.trim()).filter((src) => !/^(https?:|data:|\{\{)/i.test(src)))];
    if (local.length) out.push(`These pictures are not online, so readers won’t see them: ${local.map((l) => l || "(empty)").join(", ")}. Add them with the Image button.`);
  }
  const strange = [...new Set(`${issue.subject}\n${issue.preheader}\n${issue.body}`.replace(NAME, "").replace(UNSUBSCRIBE, "").replace(MIRROR, "").match(/\{\{[^}]*\}\}/g) ?? [])];
  if (strange.length) out.push(`I don’t know what to put here: ${strange.join(", ")}. Use {{name}}, {{unsubscribe}} or {{mirror}}.`);
  if (/\]\(https?:\/\/\)/.test(issue.body)) out.push("One link has no address.");
  return out;
}
