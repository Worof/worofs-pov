import { isId, rest } from "@/server/supabase";

/** Called by the page's button, and by Gmail's own unsubscribe button. Only POST counts, so a scanner that opens links can't remove anyone. */
export async function POST(request: Request) {
  const query = new URL(request.url).searchParams;
  const reader = query.get("r") ?? "", delivery = query.get("d") ?? "";
  if (!isId(reader)) return new Response(null, { status: 404 });
  const done = await rest<boolean>("rpc/newsletter_unsubscribe", { body: { reader, delivery: isId(delivery) ? delivery : null } }).catch(() => null);
  return new Response(null, { status: done === null ? 502 : done ? 204 : 404 });
}

export const GET = (request: Request) => Response.redirect(new URL(`/unsubscribe${new URL(request.url).search}`, request.url), 302);
