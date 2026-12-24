import { site } from "@/content/site";
import type { Step } from "@/domain/automation";
import { personalise } from "@/features/newsletter/email";
import { fingerprint, emailOf, knownTo, runnerKey } from "@/server/run-automations";
import { runNow, secret, theWorld } from "@/server/automation-world";
import { ownerOf, rest } from "@/server/supabase";

export const maxDuration = 60;

/** What the studio's Automations area asks of the server. */
export async function POST(request: Request) {
  const { token, status } = await ownerOf(request);
  if (!token) return new Response(null, { status });
  const { action, step } = ((await request.json().catch(() => null)) ?? {}) as { action?: string; step?: Step };
  const world = await theWorld();
  try {
    if (action === "state") {
      if (!world) return Response.json({ ready: false });
      await rest("rpc/automation_connect", { token, body: { fingerprint: fingerprint(runnerKey(secret())), site: site.url } });
      const seen = await rest<string | null>("rpc/automation_seen", { token, body: {} });
      return Response.json({ ...(await world.mail.state()), clock: !!seen && Date.now() - Date.parse(seen) < 12e5 });
    }
    if (!world) return Response.json({ error: "Connect Brevo first, on the Newsletter page." }, { status: 409 });
    if (action === "run") { await runNow(20_000); return Response.json({ ok: true }); }
    if (action === "test" && step?.type === "email") {
      const post = { title: "A post’s title", slug: "", excerpt: "Its introduction." };
      const email = emailOf(step, knownTo({ post }, world.owner.email), false), reader = { delivery: "", token: "", name: world.owner.name };
      const sent = await world.mail.send({ key: crypto.randomUUID(), to: world.owner.email, subject: `[Test] ${personalise(email.subject, reader, false)}`, html: personalise(email.html, reader, true), text: personalise(email.text, reader, false) });
      return sent.ok ? Response.json({ to: world.owner.email }) : Response.json({ error: sent.message }, { status: 409 });
    }
  } catch (e) {
    const text = e instanceof Error ? e.message : "";
    return Response.json({ error: /automation_/.test(text) ? "One step is left: the automation tables aren’t in your database yet." : text || "The database didn’t answer. Try again." }, { status: 409 });
  }
  return new Response(null, { status: 400 });
}
