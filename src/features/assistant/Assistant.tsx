"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { AssistantSettings } from "@/domain/assistant";
import { play } from "@/features/sound/sound";
import styles from "./assistant.module.css";

/** The conversation is only downloaded once someone opens it. */
const Chat = dynamic(() => import("./Chat").then((m) => m.Chat), { ssr: false });

export interface AssistantProps {
  me: Pick<AssistantSettings, "name" | "button" | "greeting" | "questions">;
  email: string;
  booking: string;
  /** Whether a language model writes the answers, which visitors are told. */
  thinks: boolean;
}

/** Opens the conversation from anywhere on the page. */
export const ASK = "ask-worofs-assistant";

export function Assistant(props: AssistantProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => { const ask = () => { setOpen(true); play("open"); }; addEventListener(ASK, ask); return () => removeEventListener(ASK, ask); }, []);
  // The button is hidden while the chat is open, so it can only take the focus back once it has returned.
  const close = () => { setOpen(false); play("back"); requestAnimationFrame(() => button.current?.focus({ preventScroll: true })); };
  return (
    <aside className={styles.corner} data-assistant data-open={open || undefined} aria-label={props.me.name}>
      <button ref={button} type="button" className={styles.launcher} aria-expanded={open} aria-haspopup="dialog" data-sound="none" onClick={() => { setOpen(true); play("open"); }}><PixelIcon name="assistant" /><span>{props.me.button}</span></button>
      {open && <Chat {...props} onClose={close} />}
    </aside>
  );
}
