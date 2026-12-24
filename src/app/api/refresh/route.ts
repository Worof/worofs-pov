import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/repositories/sources";
import { ownerOf } from "@/server/supabase";

function clear() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

/** The studio calls this after every change, so the site shows it at once. The database decides whether the caller is the owner. */
export async function POST(request: Request) {
  const owner = await ownerOf(request);
  if (!owner.token) return new Response(null, { status: owner.status });
  clear();
  // A page that was being drawn while the change was saved can still store the old content a moment later.
  // Waiting for it and clearing once more means "published" is true when the studio says it.
  await new Promise((done) => setTimeout(done, 1200));
  clear();
  return new Response(null, { status: 204 });
}
