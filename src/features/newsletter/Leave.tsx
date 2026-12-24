"use client";
import { useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ShutterLink } from "@/features/transition/ShutterLink";
import styles from "./past.module.css";

/** Leaving takes one press. Opening the link alone does nothing, because mail scanners open every link. */
export function Leave() {
  const [state, setState] = useState<"ask" | "busy" | "done" | "unknown" | "failed">("ask");
  const leave = async () => {
    setState("busy");
    const res = await fetch(`/api/unsubscribe${location.search}`, { method: "POST" }).catch(() => null);
    setState(res?.ok ? "done" : res?.status === 404 ? "unknown" : "failed");
  };
  return (
    <section className={`wrap ${styles.leave}`}>
      <PixelIcon name={state === "done" ? "boat" : "letter"} />
      {state === "done" ? (
        <div role="status"><h1>You’re off the list</h1><p>You won’t get the newsletter again. <span lang="ar" dir="rtl">تم إلغاء اشتراكك.</span></p></div>
      ) : (
        <><h1>Leave the newsletter?</h1><p>Press the button and you won’t get another issue. <span lang="ar" dir="rtl">اضغط على الزرار ومش هيوصلك أعداد تانية.</span></p></>
      )}
      {state === "unknown" && <p role="alert">This link doesn’t match anyone on the list. Use the link at the end of the latest issue you received.</p>}
      {state === "failed" && <p role="alert">That didn’t go through. Try again in a minute.</p>}
      {state === "done" ? <ShutterLink className="btn quiet" href="/">Back to the river</ShutterLink> : <button className="btn" disabled={state === "busy"} onClick={leave}>{state === "busy" ? "One moment…" : "Unsubscribe"}</button>}
    </section>
  );
}
