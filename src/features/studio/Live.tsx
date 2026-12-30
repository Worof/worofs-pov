"use client";
import { useEffect, useRef, useState } from "react";
import { clean } from "@/cms/clean";
import { typeOf } from "@/cms/schema";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import type { FooterBar, HeaderBar } from "@/domain/frame";
import type { Row } from "./store";
import styles from "./studio.module.css";

const WIDE = 1366;

/** The real header or footer, drawn small and changing as you type. */
export function Live({ type, data, rows }: { type: "header" | "footer"; data: unknown; rows: readonly Row[] }) {
  const box = useRef<HTMLDivElement>(null), inside = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0.5, height: 0 });
  useEffect(() => {
    const measure = () => { if (box.current && inside.current) { const scale = box.current.clientWidth / inside.current.offsetWidth; setSize({ scale, height: inside.current.offsetHeight * scale }); } };
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    watch.observe(inside.current!);
    return () => watch.disconnect();
  }, []);
  const bar = <T,>(id: string, from: unknown) => clean(typeOf(id).fields, from) as T;
  const menu = bar<HeaderBar>("header", rows.find((r) => r.type === "header")?.data).menu;
  const footer = () => { const f = bar<FooterBar>("footer", data); return { ...f, columns: f.columns.map((c) => ({ ...c, links: [...c.links, ...(c.menu ? menu : [])] })) }; };
  return (
    <div ref={box} className={styles.live} data-of={type} style={{ height: size.height || undefined }} aria-label={`How the ${type} looks now`} role="img">
      <div ref={inside} inert style={{ width: WIDE, transform: `scale(${size.scale})` }}>
        {type === "header" ? <Header bar={bar<HeaderBar>("header", data)} /> : <Footer bar={footer()} />}
      </div>
    </div>
  );
}
