import { site } from "@/content/site";
import type { Newsletter } from "@/domain/newsletter";
import { composeEmail, issueProblems, personalise } from "@/features/newsletter/email";
import { profileRepository } from "@/repositories";
import { mailer } from "@/server/mailer";
import { sendNext } from "@/server/send-issue";
import { isId, ownerOf, rest } from "@/server/supabase";

export const maxDuration = 60;

const fail = (error: string, status = 409) => Response.json({ error }, { status });
const SETUP = "Sending isn’t set up yet.";

/** Everything the studio's Newsletter area asks of the server. Only the owner gets past the first line. */
export async function POST(request: Request) {
  const { token, status } = await ownerOf(request);
  if (!token) return new Response(null, { status });
  const { action, id = "" } = ((await request.json().catch(() => null)) ?? {}) as { action?: string; id?: string };
  const { name, email } = await profileRepository.settings();
  const mail = mailer({ name: `${name} | ${site.name}`, email });
  if (action === "state") return Response.json(mail ? await mail.state() : { ready: false });
  if (!mail) return fail(SETUP);
  if (!isId(id)) return fail("This issue isn’t here any more.", 404);

  const [issue] = await rest<Newsletter[]>(`newsletters?id=eq.${id}&select=*`, { token });
  if (!issue) return fail("This issue isn’t here any more.", 404);
  try {
    if (action === "test") {
      const { html, text } = composeEmail(issue, site.url, { track: false });
      const reader = { delivery: "", token: "", name };
      const sent = await mail.send({ key: crypto.randomUUID(), to: email, subject: `[Test] ${personalise(issue.subject, reader, false)}`, html: personalise(html, reader, true), text: personalise(text, reader, false) });
      return sent.ok ? Response.json({ to: email }) : fail(sent.message);
    }
    if (action === "start") {
      const [problem] = issueProblems(issue);
      if (problem) return fail(problem);
      // Nothing is locked until the service says it is ready.
      const now = await mail.state();
      if (!now.ready) return fail(now.problem ?? SETUP);
      await rest("rpc/newsletter_start", { token, body: { issue: id, targets: composeEmail(issue, site.url).links } });
      return Response.json({ started: true });
    }
    if (action === "retry") return Response.json({ left: await rest<number>("rpc/newsletter_retry", { token, body: { issue: id } }) });
    if (action === "next") {
      return Response.json(await sendNext(issue, {
        claim: (how_many) => rest("rpc/newsletter_claim", { token, body: { issue: id, how_many } }),
        report: (results) => rest("rpc/newsletter_report", { token, body: { issue: id, results } }),
      }, mail, site.url));
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : "The database didn’t answer. Try again.");
  }
  return new Response(null, { status: 400 });
}
