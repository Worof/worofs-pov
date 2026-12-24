export interface Message {
  /** The same key never sends twice, so a retry after a lost answer is safe. */
  key: string;
  to: string;
  name?: string;
  subject: string;
  html: string;
  text: string;
  /** Lets Gmail and others show their own unsubscribe button. */
  unsubscribe?: string;
}

/** "address": this one can't be reached. "limit": wait. "setup": something has to be fixed first. */
export type Sent = { ok: true } | { ok: false; why: "address" | "limit" | "setup"; message: string };

export interface MailerState {
  ready: boolean;
  /** What is missing, in words that can be shown. */
  problem?: string;
  from?: string;
  /** Emails left today, when the service says. */
  left?: number;
}

export interface Mailer {
  state(): Promise<MailerState>;
  send(message: Message): Promise<Sent>;
}

interface BrevoError { code?: string; message?: string }

/** Sends through the Brevo account Worof already uses. */
export class BrevoMailer implements Mailer {
  private from: Promise<string> | null = null;
  constructor(private readonly key: string, private readonly sender: { name: string; email: string }, private readonly base = "https://api.brevo.com/v3") {}

  private call(path: string, body?: unknown) {
    return fetch(this.base + path, { method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(12_000), headers: { "api-key": this.key, accept: "application/json", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  }

  async state(): Promise<MailerState> {
    try {
      const account = await this.call("/account");
      if (!account.ok) return { ready: false, problem: setupProblem(await read(account)) };
      const { plan = [] } = (await account.json()) as { plan?: { type?: string; creditsType?: string; credits?: number }[] };
      const daily = plan.find((p) => p.creditsType === "sendLimit" && p.type !== "sms");
      return { ready: true, from: await this.address(), ...(typeof daily?.credits === "number" && { left: daily.credits }) };
    } catch {
      return { ready: false, problem: "Brevo didn’t answer. Try again in a minute." };
    }
  }

  /** Her own address if Brevo has verified it, or else the first one it has. */
  private address() {
    return (this.from ??= (async () => {
      const res = await this.call("/senders");
      const { senders = [] } = (res.ok ? await res.json() : {}) as { senders?: { email: string; active: boolean }[] };
      const usable = senders.filter((s) => s.active).map((s) => s.email);
      return usable.includes(this.sender.email) ? this.sender.email : (usable[0] ?? this.sender.email);
    })().catch(() => this.sender.email));
  }

  async send(m: Message): Promise<Sent> {
    const email = {
      sender: { name: this.sender.name, email: await this.address() }, replyTo: { email: this.sender.email, name: this.sender.name },
      to: [{ email: m.to, ...(m.name && { name: m.name.slice(0, 70) }) }], subject: m.subject, htmlContent: m.html, textContent: m.text, tags: ["newsletter"],
    };
    const extra = m.unsubscribe ? { "List-Unsubscribe": `<${m.unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : {};
    try {
      let res = await this.call("/smtp/email", { ...email, headers: { idempotencyKey: m.key, ...extra } });
      if (res.ok) return { ok: true };
      let error = await read(res);
      // Brevo may refuse the unsubscribe headers. The link inside the email still works, so send without them.
      if (res.status === 400 && /header/i.test(error.message ?? "")) {
        res = await this.call("/smtp/email", { ...email, headers: { idempotencyKey: m.key } });
        if (res.ok) return { ok: true };
        error = await read(res);
      }
      if (error.code === "duplicate_request") return { ok: true };
      if (res.status === 402 || error.code === "not_enough_credits") return { ok: false, why: "limit", message: "Today’s Brevo limit is used up. The rest are waiting: continue tomorrow." };
      if (res.status === 429 || res.status >= 500) return { ok: false, why: "limit", message: "Brevo is busy. The rest are waiting: continue in a few minutes." };
      if (res.status === 401 || res.status === 403 || /sender/i.test(error.message ?? "")) return { ok: false, why: "setup", message: setupProblem(error) };
      return { ok: false, why: "address", message: error.message ?? "Brevo refused this address." };
    } catch {
      return { ok: false, why: "limit", message: "Brevo didn’t answer. The rest are waiting: continue in a minute." };
    }
  }
}

const read = (res: Response) => res.json().catch(() => ({})) as Promise<BrevoError>;
function setupProblem({ message = "" }: BrevoError): string {
  if (/\bip\b/i.test(message)) return "Brevo is blocking the site because its IP address is unknown. In Brevo open Settings → Security → Authorized IPs and choose “Deactivate for API”.";
  if (/sender/i.test(message)) return "Brevo doesn’t accept the sender address. In Brevo open Settings → Senders and verify it.";
  return "Brevo doesn’t accept the key. Create a new API key in Brevo and replace BREVO_API_KEY in Vercel, then redeploy.";
}

/** Composition root for sending: a different service would be another class here. */
export function mailer(sender: { name: string; email: string }): Mailer | null {
  const key = process.env.BREVO_API_KEY?.trim();
  return key ? new BrevoMailer(key, sender, process.env.BREVO_API_URL || undefined) : null;
}
