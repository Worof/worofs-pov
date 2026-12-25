import { Fragment } from "react";
import { parseInline, parseMarkdown, type Inline } from "@/cms/markdown";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { CopyBox } from "./CopyBox";
import styles from "./Markdown.module.css";

function Inlines({ nodes }: { nodes: readonly Inline[] }) {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text": return <Fragment key={i}>{n.text}</Fragment>;
      case "code": return <code key={i} dir="ltr">{n.text}</code>;
      case "strong": return <strong key={i}><Inlines nodes={n.children} /></strong>;
      case "em": return <em key={i}><Inlines nodes={n.children} /></em>;
      case "link": return n.href.startsWith("/") ? <ShutterLink key={i} href={n.href}><Inlines nodes={n.children} /></ShutterLink> : <a key={i} href={n.href}><Inlines nodes={n.children} /></a>;
    }
  });
}

/** One line of text that may hold bold, links and the like. */
export const Line = ({ text }: { text: string }) => <Inlines nodes={parseInline(text)} />;

/** Prose from the studio, drawn as React elements. */
export function Markdown({ text }: { text: string }) {
  const arabic = isArabic(text);
  return parseMarkdown(text).map((b, i) => {
    switch (b.type) {
      case "p": return <p key={i}><Inlines nodes={b.children} /></p>;
      case "h2": return <h2 key={i}><Inlines nodes={b.children} /></h2>;
      case "h3": return <h3 key={i}><Inlines nodes={b.children} /></h3>;
      case "quote": return <p key={i} className={styles.quote}><Inlines nodes={b.children} /></p>;
      case "ul": return <ul key={i}>{b.items.map((x, j) => <li key={j}><Inlines nodes={x} /></li>)}</ul>;
      case "ol": return <ol key={i}>{b.items.map((x, j) => <li key={j}><Inlines nodes={x} /></li>)}</ol>;
      case "flow": {
        const rtl = b.items.some((x) => x[0]?.type === "text" && isArabic(x[0].text));
        return <ol key={i} className={styles.flow} dir={rtl ? "rtl" : "ltr"}>{b.items.map((x, j) => <li key={j}><Inlines nodes={x} /></li>)}</ol>;
      }
      case "copy": return <CopyBox key={i} text={b.text} arabic={arabic} />;
      // eslint-disable-next-line @next/next/no-img-element -- its size isn't known until it loads
      case "image": return <img key={i} src={b.src} alt={b.alt} loading="lazy" className={styles.image} />;
      case "rule": return <hr key={i} className={styles.rule} />;
    }
  });
}
