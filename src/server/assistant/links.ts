import { site } from "@/content/site";
import { tidy } from "./knowledge";

/** Lets text through as it arrives, and holds back a link until it is whole. A link to a page that doesn’t exist becomes plain words. */
export class LinkGate {
  private held = "";
  constructor(private readonly known: ReadonlySet<string>) {}

  push(text: string): string {
    this.held += text;
    let out = "";
    for (;;) {
      const open = this.held.indexOf("[");
      if (open < 0) { out += this.held; this.held = ""; return out; }
      out += this.held.slice(0, open);
      this.held = this.held.slice(open);
      const link = /^\[([^\]\n]*)\]\(([^)\s]*)\)/.exec(this.held);
      if (link) { out += this.settle(link[1]!, link[2]!); this.held = this.held.slice(link[0].length); continue; }
      if (/^\[[^\]\n]{0,200}(?:\]?|\]\([^)\s]{0,600})$/.test(this.held)) return out;
      out += "["; this.held = this.held.slice(1);
    }
  }
  end(): string {
    const rest = this.held;
    this.held = "";
    return rest;
  }
  private settle(label: string, address: string): string {
    const href = address.startsWith(site.url) ? address.slice(site.url.length) || "/" : address;
    return this.known.has(tidy(href)) ? `[${label}](${href})` : label;
  }
}
