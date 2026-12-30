import type { Letter } from "@/domain/letter";

/** BREVO_API_KEY lives only in the host’s settings. Without it, messages are still kept in the studio. */
const key = () => process.env.BREVO_API_KEY?.trim();
export const canMail = () => Boolean(key());

/** Sends a visitor’s message to Worof. The reply goes to the visitor. It is plain text, so nothing in it can run or hide. */
export async function mailLetter(letter: Letter, to: string): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", signal: AbortSignal.timeout(10_000), cache: "no-store",
    headers: { "api-key": key()!, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Worof’s POV", email: process.env.CONTACT_FROM?.trim() || to },
      to: [{ email: to }],
      replyTo: { name: letter.name, email: letter.email },
      subject: letter.about ? `${letter.name}: ${letter.about}` : `A message from ${letter.name}`,
      textContent: `${letter.message}\n\n${letter.name}\n${letter.email}${letter.about ? `\nAbout: ${letter.about}` : ""}\n\nSent from the Write to me pop-up. Reply to answer ${letter.name} directly.`,
    }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? `Brevo answered ${res.status}`);
}
