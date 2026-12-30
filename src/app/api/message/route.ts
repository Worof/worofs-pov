import { cmsReady } from "@/cms/env";
import { readLetter } from "@/domain/letter";
import { content } from "@/repositories";
import { canMail, mailLetter } from "@/server/mailer";
import { rest } from "@/server/supabase";

const answer = (status: number) => new Response(null, { status });

/** Keeps a visitor’s message in the database and sends it on by email. Either one is enough for the visitor to hear "sent". */
export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 30_000) return answer(413);
  let data: unknown;
  try { data = JSON.parse(body); } catch { return answer(400); }
  // People never see this field. Programs fill in everything.
  if ((data as { website?: unknown } | null)?.website) return answer(204);
  const letter = readLetter(data);
  if (!letter) return answer(400);

  if (cmsReady) {
    try {
      await rest("messages", { body: letter });
    } catch (e) {
      // The database counts messages, so a flood stops here and never reaches the inbox.
      if (/too many/i.test(String(e))) return answer(429);
      console.error("A message wasn’t kept:", e);
      if (!canMail()) return answer(502);
      try { await mailLetter(letter, (await content("en").profile.settings()).email); return answer(204); } catch (again) { console.error("Nor was it sent:", again); return answer(502); }
    }
  }
  if (canMail()) await mailLetter(letter, (await content("en").profile.settings()).email).catch((e) => console.error("A message was kept but not emailed:", e));
  return answer(cmsReady || canMail() ? 204 : 502);
}
