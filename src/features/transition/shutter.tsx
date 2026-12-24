"use client";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

type Point = { x: number; y: number };
const Ctx = createContext<(href: string, at?: Point) => void>(() => {});

/** Page changes work like a camera iris: it closes on what you clicked and opens on the next page. */
export function ShutterProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const reduced = useReducedMotion();
  const view = useRef<HTMLDivElement>(null);
  const pending = useRef(false);

  const go = useCallback(
    (href: string, at?: Point) => {
      const el = view.current;
      if (!el || reduced || pending.current || href.split("?")[0] === window.location.pathname) return router.push(href);
      pending.current = true;
      const box = el.getBoundingClientRect();
      const x = (at?.x ?? innerWidth / 2) - box.left;
      const y = (at?.y ?? innerHeight / 2) - box.top;
      const r = Math.hypot(innerWidth, innerHeight);
      const close = el.animate(
        [{ clipPath: `circle(${r}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }],
        { duration: 480, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" },
      );
      close.finished.then(() => router.push(href)).catch(() => router.push(href));
      // Never leave a visitor in the dark if the next page fails to arrive.
      window.setTimeout(() => {
        if (pending.current) {
          pending.current = false;
          el.getAnimations().forEach((a) => a.cancel());
        }
      }, 4000);
    },
    [reduced, router],
  );

  useEffect(() => {
    const el = view.current;
    if (!el || !pending.current) return;
    pending.current = false;
    el.getAnimations().forEach((a) => a.cancel());
    const r = Math.hypot(innerWidth, innerHeight);
    el.animate(
      [{ clipPath: `circle(0px at 50vw 45vh)` }, { clipPath: `circle(${r}px at 50vw 45vh)` }],
      { duration: 620, easing: "cubic-bezier(.2,.7,.2,1)" },
    );
  }, [path]);

  return (
    <Ctx.Provider value={go}>
      <div ref={view}>{children}</div>
    </Ctx.Provider>
  );
}

export const useShutter = () => useContext(Ctx);
