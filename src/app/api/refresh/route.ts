import { revalidatePath, revalidateTag } from "next/cache";
import { SUPABASE_KEY, SUPABASE_URL, cmsReady } from "@/cms/env";
import { CONTENT_TAG } from "@/repositories/sources";

function clear() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

/** The studio calls this after every change, so the site shows it at once. The database decides whether the caller is the owner. */
export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!cmsReady || !authorization.startsWith("Bearer ")) return new Response(null, { status: 401 });
  const owner = await fetch(`${SUPABASE_URL}/rest/v1/rpc/am_i_owner`, {
    method: "POST", cache: "no-store", body: "{}",
    headers: { apikey: SUPABASE_KEY, authorization, "content-type": "application/json" },
  }).then(async (r) => r.ok && (await r.json()) === true).catch(() => false);
  if (!owner) return new Response(null, { status: 403 });
  clear();
  // A page that was being drawn while the change was saved can still store the old content a moment later.
  // Waiting for it and clearing once more means "published" is true when the studio says it.
  await new Promise((done) => setTimeout(done, 1200));
  clear();
  return new Response(null, { status: 204 });
}
