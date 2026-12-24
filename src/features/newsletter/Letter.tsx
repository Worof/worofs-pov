"use client";
import { useEffect, useState } from "react";

/** An email shown as it was designed. The sandbox lets the page measure it, but nothing inside it can run. */
export function Letter({ html, title, slug }: { html: string; title: string; slug?: string }) {
  const [height, setHeight] = useState(700);
  useEffect(() => {
    if (!slug) return;
    try {
      const key = `pov-read:${slug}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    void fetch("/api/newsletter/view", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) }).catch(() => {});
  }, [slug]);
  return (
    <iframe
      title={title} srcDoc={html} sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" style={{ height }}
      onLoad={(e) => {
        const frame = e.currentTarget, page = frame.contentDocument;
        if (!page?.body) return;
        const fit = () => setHeight(Math.min(Math.ceil(page.documentElement.getBoundingClientRect().height || page.body.scrollHeight) + 2, 30000));
        fit();
        new ResizeObserver(fit).observe(page.body);
      }}
    />
  );
}
