"use client";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { play } from "@/features/sound/sound";
import { pixelIris } from "./pixel-iris";

type Point = { x: number; y: number };
type Go = (href: string, at?: Point) => void;
const Ctx = createContext<Go | null>(null);

/** Page changes work like the end of a level: blocks close in on what you clicked and open on the next page. The header stays in view. */
export function ShutterProvider({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pending = useRef(false);

  const go = useCallback<Go>(
    (href, at) => {
      const el = canvas.current;
      if (!el || reduced || pending.current || /^(https?:|mailto:)/.test(href) || href.split(/[?#]/)[0] === window.location.pathname) return router.push(href);
      pending.current = true;
      play("close");
      void pixelIris(el, at ?? { x: innerWidth / 2, y: innerHeight / 2 }, "close", 380).then(() => router.push(href));
      // Never leave a visitor in the dark if the next page fails to arrive.
      window.setTimeout(() => {
        if (!pending.current) return;
        pending.current = false;
        el.width = 0;
      }, 4000);
    },
    [reduced, router],
  );

  useEffect(() => {
    const el = canvas.current;
    if (!el || !pending.current) return;
    pending.current = false;
    play("arrive");
    void pixelIris(el, { x: innerWidth / 2, y: innerHeight * 0.45 }, "open", 480).then(() => { el.width = 0; });
  }, [path]);

  return (
    <Ctx.Provider value={go}>
      {children}
      {header}
      <canvas ref={canvas} width={0} height={0} aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 45, pointerEvents: "none" }} />
    </Ctx.Provider>
  );
}

/** Null outside the provider, so a link there behaves like any other link instead of doing nothing. */
export const useShutter = () => useContext(Ctx);
