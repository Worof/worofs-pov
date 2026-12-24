import { after } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, cmsReady } from "@/cms/env";
import { readEmail } from "@/domain/subscriber";
import { runNow } from "@/server/automation-world";

export const maxDuration = 60;

/** Adds an address to the newsletter list. The answer is the same for a new address and one already on the list. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown; page?: unknown; website?: unknown } | null;
  // People never see the "website" field. Whoever fills it in is a script, and is told it worked.
  if (body?.website) return new Response(null, { status: 204 });
  const email = readEmail(body?.email);
  if (!email) return new Response(null, { status: 422 });
  if (!cmsReady) return new Response(null, { status: 503 });
  const saved = await fetch(`${SUPABASE_URL}/rest/v1/subscribers`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { apikey: SUPABASE_KEY, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({ email, page: typeof body?.page === "string" ? body.page.slice(0, 200) : "" }),
  }).then((r) => r.ok).catch(() => false);
  // A welcome email shouldn't wait for the clock.
  if (saved) after(() => runNow());
  return new Response(null, { status: saved ? 204 : 502 });
}
