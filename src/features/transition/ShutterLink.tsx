"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useShutter } from "./shutter";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

/** A normal link (new tab, middle click and no-JS all work) that uses the iris on a plain click. */
export function ShutterLink({ href, onClick, ...rest }: Props) {
  const go = useShutter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (!go || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        const viaPointer = e.clientX || e.clientY;
        go(href, viaPointer ? { x: e.clientX, y: e.clientY } : undefined);
      }}
      {...rest}
    />
  );
}
