"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { play } from "@/features/sound/sound";
import type { Sound } from "@/features/sound/tunes";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const TARGETS = "a[href], button, summary";

/**
 * The small responses that make the site feel like a game, in one place:
 * things marked with data-fx start when they scroll into view, and links and buttons click, blip and throw a few pixels.
 */
export function Effects() {
  const path = usePathname();
  const reduced = useReducedMotion();

  useEffect(() => { (window as { povReady?: boolean }).povReady = true; }, []);

  useEffect(() => {
    if (reduced) return;
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        target.setAttribute("data-seen", "");
        if (target.getAttribute("data-fx") === "checkpoint" && scrollY > 80) play("checkpoint");
      }
    }, { rootMargin: "0px 0px -12% 0px" });
    const watch = (root: ParentNode) => root.querySelectorAll("[data-fx]:not([data-seen])").forEach((el) => seen.observe(el));
    watch(document);
    const added = new MutationObserver((changes) => changes.forEach((c) => c.addedNodes.forEach((n) => n instanceof Element && watch(n.parentElement ?? n))));
    added.observe(document.body, { childList: true, subtree: true });
    return () => { seen.disconnect(); added.disconnect(); };
  }, [path, reduced]);

  useEffect(() => {
    const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>(TARGETS) : null);
    let last: Element | null = null;
    const over = (e: PointerEvent) => {
      const el = e.pointerType === "mouse" ? target(e) : null;
      if (el && el !== last) play("move");
      last = el;
    };
    const click = (e: MouseEvent) => {
      const el = target(e);
      if (!el) return;
      // data-sound names another sound; "none" means the component plays its own.
      const sound = el.dataset.sound ?? "select";
      if (sound !== "none") play(sound as Sound);
      if (!reduced && (e.clientX || e.clientY)) burst(e.clientX, e.clientY);
    };
    addEventListener("pointerover", over, { passive: true });
    addEventListener("click", click, { capture: true });
    return () => { removeEventListener("pointerover", over); removeEventListener("click", click, { capture: true }); };
  }, [reduced]);

  return null;
}

/** Eight squares fly out of the point and are gone in a third of a second. */
export function burst(x: number, y: number, colours: readonly string[] = ["#ff765e", "#ffc94d", "#fffdf8", "#101f31"], count = 8, reach = 38) {
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const angle = (i / count) * Math.PI * 2 + 0.3, far = reach * (i % 2 ? 1 : 0.65);
    Object.assign(bit.style, { position: "fixed", zIndex: "60", left: `${x - 4}px`, top: `${y - 4}px`, width: "8px", height: "8px", background: colours[i % colours.length], pointerEvents: "none" });
    document.body.append(bit);
    bit.animate([{ transform: "none" }, { transform: `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far}px)` }], { duration: 320, easing: "steps(6)" }).finished.finally(() => bit.remove());
  }
}
