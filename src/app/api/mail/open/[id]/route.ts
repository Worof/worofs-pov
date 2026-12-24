import { after } from "next/server";
import { isId, rest } from "@/server/supabase";

const DOT = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

/** The one-pixel image at the end of an issue. The reader never waits for the count. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isId(id)) after(() => rest("rpc/newsletter_opened", { body: { delivery: id } }).catch(() => {}));
  return new Response(DOT, { headers: { "content-type": "image/gif", "cache-control": "no-store, max-age=0" } });
}
