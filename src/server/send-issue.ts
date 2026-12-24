import type { Newsletter } from "@/domain/newsletter";
import { composeEmail, personalise } from "@/features/newsletter/email";
import type { Mailer, Sent } from "./mailer";

interface Person { id: string; email: string; name: string; token: string }
/** What sending needs from the database. */
export interface Outbox {
  claim(howMany: number): Promise<readonly Person[]>;
  report(results: readonly { id: string; status: "sent" | "failed" | "queued"; error?: string }[]): Promise<number>;
}

const TOGETHER = 4;

/** Sends to the next few people and says how many are left. Stops at the first problem that would hit everyone, and leaves them in the queue. */
export async function sendNext(issue: Newsletter, outbox: Outbox, mail: Mailer, site: string, howMany = 12): Promise<{ left: number; paused?: string }> {
  const people = await outbox.claim(howMany);
  if (!people.length) return { left: await outbox.report([]) };
  const email = composeEmail(issue, site);
  const results: { id: string; status: "sent" | "failed" | "queued"; error?: string }[] = [];
  let paused: string | undefined;
  for (let i = 0; i < people.length; i += TOGETHER) {
    const group = people.slice(i, i + TOGETHER);
    if (paused) { results.push(...group.map((p) => ({ id: p.id, status: "queued" as const }))); continue; }
    const sent = await Promise.all(group.map((p): Promise<Sent> => {
      const reader = { delivery: p.id, token: p.token, name: p.name };
      return mail.send({ key: p.id, to: p.email, name: p.name, subject: personalise(issue.subject, reader, false), html: personalise(email.html, reader, true), text: personalise(email.text, reader, false), unsubscribe: `${site}/api/unsubscribe?r=${p.token}&d=${p.id}` });
    }));
    sent.forEach((s, n) => {
      const { id } = group[n]!;
      if (s.ok) results.push({ id, status: "sent" });
      else if (s.why === "address") results.push({ id, status: "failed", error: s.message });
      else { paused = s.message; results.push({ id, status: "queued" }); }
    });
  }
  return { left: await outbox.report(results), ...(paused && { paused }) };
}
