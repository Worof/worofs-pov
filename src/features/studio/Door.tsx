"use client";
import { useState } from "react";
import { Monogram } from "@/components/ui/Wordmark";
import { StudioError, type StudioStore } from "./store";
import styles from "./studio.module.css";

/** Sign in, or choose a new password after a reset email. There is no way to sign up. */
export function Door({ mode, store, onOpen }: { mode: "signed-out" | "stranger" | "new-password"; store: StudioStore; onOpen(): void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const attempt = async (work: () => Promise<string | void>) => {
    setBusy(true);
    setSaid(null);
    try {
      const text = await work();
      if (text) setSaid({ text });
    } catch (e) {
      setSaid({ text: e instanceof StudioError ? e.message : "That didn’t work. Try again.", bad: true });
    }
    setBusy(false);
  };

  if (mode === "stranger") {
    return <div className={styles.door}><Monogram /><h1>This studio isn’t yours</h1><p>The account you’re signed in with can’t change anything here.</p><button className="btn" onClick={() => attempt(async () => { await store.signOut(); onOpen(); })}>Sign out</button></div>;
  }
  const fresh = mode === "new-password";
  return (
    <form className={styles.door} onSubmit={(e) => { e.preventDefault(); void attempt(async () => { await (fresh ? store.setPassword(password) : store.signIn(email, password)); onOpen(); }); }}>
      <Monogram />
      <h1>{fresh ? "Choose a new password" : "Worof’s studio"}</h1>
      {!fresh && <label>Email<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>}
      <label>Password<input type="password" required minLength={fresh ? 10 : undefined} autoComplete={fresh ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {said && <p role={said.bad ? "alert" : "status"} className={said.bad ? styles.error : undefined}>{said.text}</p>}
      <button className="btn" disabled={busy}>{busy ? "One moment…" : fresh ? "Save password" : "Sign in"}</button>
      {!fresh && <button type="button" className={styles.plain} disabled={busy} onClick={() => attempt(async () => { if (!email) throw new StudioError("Type your email first."); await store.sendReset(email); return "If that’s the owner’s address, a reset link is on its way."; })}>Forgot password</button>}
    </form>
  );
}
