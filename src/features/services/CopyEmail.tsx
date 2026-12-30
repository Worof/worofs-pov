"use client";
import { useState } from "react";
import { useWords } from "@/i18n/context";

/** For people whose browser has no mail app behind a mailto link. */
export function CopyEmail({ email }: { email: string }) {
  const t = useWords();
  const [done, setDone] = useState(false);
  const copy = async () => {
    // Without permission to copy, the address beside the button can still be selected.
    if (!(await navigator.clipboard?.writeText(email).then(() => true, () => false))) return;
    setDone(true);
    setTimeout(() => setDone(false), 2500);
  };
  return <button type="button" className="btn quiet" onClick={copy}><span aria-live="polite">{done ? t.copied : t.copyEmail}</span></button>;
}
