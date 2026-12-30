import { content } from "@/repositories";
import { canMail, mailLetter } from "@/server/mailer";
import { ownerOf } from "@/server/supabase";

/** Lets the owner check that email works, and tells her in words when it doesn’t. */
export async function POST(request: Request) {
  const owner = await ownerOf(request);
  if (!owner.token) return new Response(null, { status: owner.status });
  if (!canMail()) return Response.json({ says: "Email isn’t connected yet. Add BREVO_API_KEY in Vercel, under Settings, Environment Variables, then redeploy. Messages are kept here meanwhile." });
  const { email, name } = await content("en").profile.settings();
  try {
    await mailLetter({ name, email, about: "Test", message: "This is a test. Messages from your site will arrive like this one." }, email);
    return Response.json({ says: `Sent to ${email}. If it isn’t there in a minute, look in spam.` });
  } catch (e) {
    return Response.json({ says: `Brevo refused it: ${e instanceof Error ? e.message : "no reason given"}` });
  }
}
