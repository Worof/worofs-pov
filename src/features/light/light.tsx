"use client";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

export type Light = "day" | "night";
const KEY = "pov-light";
const EVENT = "pov-light-change";

/**
 * Runs before paint, so a returning night visitor never sees a cream flash.
 * It also allows entrances, and takes that back if the page’s own script hasn’t arrived in time to play them.
 */
export const lightScript = `try{if(localStorage.getItem("${KEY}")==="night")document.documentElement.dataset.light="night"}catch(e){}
if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.motion="";setTimeout(function(){if(!window.povReady)delete document.documentElement.dataset.motion},4000)}`;

const read = (): Light => (document.documentElement.dataset.light === "night" ? "night" : "day");
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

const Ctx = createContext<{ light: Light; toggle: () => void }>({ light: "day", toggle: () => {} });

export function LightProvider({ children }: { children: React.ReactNode }) {
  const light = useSyncExternalStore(subscribe, read, () => "day" as Light);
  const toggle = useCallback(() => {
    const next: Light = read() === "night" ? "day" : "night";
    document.documentElement.dataset.light = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice just lasts for this visit */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  const value = useMemo(() => ({ light, toggle }), [light, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLight = () => useContext(Ctx);
