import { cmsReady } from "@/cms/env";
import { rest } from "@/server/supabase";

/** Counts one reading of an issue on the site. */
export async function POST(request: Request) {
  const { slug } = ((await request.json().catch(() => null)) ?? {}) as { slug?: unknown };
  if (cmsReady && typeof slug === "string" && slug.length <= 120) await rest("rpc/newsletter_viewed", { body: { issue: slug } }).catch(() => {});
  return new Response(null, { status: 204 });
}
