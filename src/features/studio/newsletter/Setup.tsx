import { useState } from "react";
import type { SendingState } from "./newsletter-store";
import styles from "./newsletter.module.css";

/** What to do once, before the first issue can go out. The key goes from Brevo to Vercel and never through this page. */
export function Setup({ state, onCheck }: { state: SendingState; onCheck(): Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <section className={styles.setup} aria-labelledby="setup">
      <h2 id="setup">{state.problem ? "Sending needs your attention" : "Connect Brevo to start sending"}</h2>
      {state.problem ? <p>{state.problem}</p> : (
        <>
          <p>You can write, import contacts and save drafts now. Sending starts after this one-time step, about five minutes.</p>
          <ol>
            <li>In <a href="https://app.brevo.com/settings/keys/api" target="_blank" rel="noreferrer">Brevo → Settings → SMTP &amp; API → API Keys</a>, generate a new key and copy it.</li>
            <li>In <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Vercel</a>, open the site’s project → Settings → Environment Variables. Add <code>BREVO_API_KEY</code>, paste the key as its value and save.</li>
            <li>Still in Vercel, open Deployments, press the three dots on the newest one and choose Redeploy.</li>
            <li>In Brevo → Settings → Security → Authorized IPs, make sure blocking is off for API keys. Vercel’s address changes, so Brevo would block it.</li>
          </ol>
          <p>Treat the key like a password: paste it only in Vercel.</p>
        </>
      )}
      <button type="button" className="btn quiet" disabled={busy} onClick={async () => { setBusy(true); await onCheck(); setBusy(false); }}>{busy ? "Checking…" : "Check again"}</button>
    </section>
  );
}
