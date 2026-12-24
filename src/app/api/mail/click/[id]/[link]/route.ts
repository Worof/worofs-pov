import { site } from "@/content/site";
import { isId, rest } from "@/server/supabase";

/** Counts a click and passes the reader on. The address comes from the issue itself, never from the request. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; link: string }> }) {
  const { id, link } = await params;
  const n = Number(link);
  const to = isId(id) && Number.isInteger(n) && n > 0 && n < 1000 ? await rest<string | null>("rpc/newsletter_clicked", { body: { delivery: id, link: n } }).catch(() => null) : null;
  return new Response(null, { status: 302, headers: { location: to && /^https?:\/\//i.test(to) ? to : `${site.url}/newsletter`, "cache-control": "no-store" } });
}
