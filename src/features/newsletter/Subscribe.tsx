"use client";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { readEmail } from "@/domain/subscriber";
import { play } from "@/features/sound/sound";
import styles from "./Subscribe.module.css";

const WORDS = {
  en: { email: "Your email", go: "Subscribe", wait: "One moment…", promise: "Only the newsletter, nothing else. Leave whenever you like.", done: "You’re in!", doneText: "See you in the next issue.", typo: "That doesn’t look like an email address. Check it and try again.", failed: "That didn’t go through. Try again in a minute." },
  ar: { email: "إيميلك", go: "اشترك", wait: "ثانية واحدة…", promise: "هيوصلك العدد الجديد بس. وتقدر تلغي في أي وقت.", done: "تم الاشتراك!", doneText: "نتقابل في العدد الجاي.", typo: "الإيميل شكله مش مظبوط. راجعه وجرّب تاني.", failed: "الاشتراك ماتمش. جرّب تاني بعد دقيقة." },
} as const;

export function Subscribe({ title, text, lang = "en" }: { title: string; text: string; lang?: "en" | "ar" }) {
  const t = WORDS[lang];
  const id = useId();
  const page = usePathname();
  const [state, setState] = useState<"idle" | "busy" | "done" | "typo" | "failed">("idle");
  const wrong = state === "typo" || state === "failed";

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!readEmail(form.get("email"))) {
      play("wrong");
      return setState("typo");
    }
    setState("busy");
    const res = await fetch("/api/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: form.get("email"), website: form.get("website"), page }) }).catch(() => null);
    play(res?.ok ? "win" : "wrong");
    setState(res?.ok ? "done" : res?.status === 422 ? "typo" : "failed");
  };

  return (
    <section className={styles.box} data-done={state === "done" || undefined} id="subscribe" aria-labelledby={`${id}-title`} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <PixelIcon name={state === "done" ? "heart" : "letter"} className={styles.icon} />
      <div className={styles.words} role={state === "done" ? "status" : undefined}>
        <h2 id={`${id}-title`} lang={lang}>{state === "done" ? t.done : title}</h2>
        <p>{state === "done" ? t.doneText : text}</p>
      </div>
      {state !== "done" && (
        <form className={styles.form} onSubmit={submit} noValidate>
          <label htmlFor={`${id}-email`}>{t.email}</label>
          <div>
            <input id={`${id}-email`} name="email" type="email" autoComplete="email" inputMode="email" dir="ltr" placeholder="you@example.com" aria-invalid={state === "typo" || undefined} aria-describedby={`${id}-note`} />
            <button className="btn" disabled={state === "busy"}>{state === "busy" ? t.wait : t.go}</button>
          </div>
          <input className={styles.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <p id={`${id}-note`} role={wrong ? "alert" : undefined} data-wrong={wrong || undefined}>{state === "typo" ? t.typo : state === "failed" ? t.failed : t.promise}</p>
        </form>
      )}
    </section>
  );
}
