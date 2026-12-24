"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "@/features/sound/sound";
import { isArabic } from "@/lib/text";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** Dialogue that types itself once it is in view. All of it is there from the start, so nothing jumps and screen readers get the whole line. */
export function Typed({ text }: { text: string }) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  // Arabic letters join, so it goes word by word.
  const parts = isArabic(text) ? text.split(/(?<=\s)/) : [...text];

  useEffect(() => {
    const el = box.current;
    if (!el || reduced) return;
    let timer: ReturnType<typeof setInterval>;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      watch.disconnect();
      let n = 0;
      timer = setInterval(() => {
        n += 1;
        setShown(n);
        if (n % 3 === 0) play("type");
        if (n >= parts.length) clearInterval(timer);
      }, isArabic(text) ? 90 : 26);
    }, { rootMargin: "0px 0px -15% 0px" });
    watch.observe(el);
    return () => { watch.disconnect(); clearInterval(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- parts follows text
  }, [text, reduced]);

  if (shown === null || reduced) return <span ref={box} data-fx={reduced ? undefined : "typed"}>{text}</span>;
  return <span ref={box} data-seen="">{parts.slice(0, shown).join("")}<span style={{ color: "transparent" }}>{parts.slice(shown).join("")}</span></span>;
}
