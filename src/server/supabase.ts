import { SUPABASE_KEY, SUPABASE_URL, cmsReady } from "@/cms/env";

/** A database call from the server. Without a token it acts as a visitor; with one, as whoever signed in. There is no master key anywhere. */
export async function rest<T>(path: string, { token, body }: { token?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: body === undefined ? "GET" : "POST", cache: "no-store", signal: AbortSignal.timeout(10_000),
    headers: { apikey: SUPABASE_KEY, "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error((text && (JSON.parse(text) as { message?: string }).message) || `The database answered ${res.status}`);
  return (text ? JSON.parse(text) : null) as T;
}

/** The database decides whether the caller is the owner. */
export async function ownerOf(request: Request): Promise<{ token: string; status: 200 } | { token: null; status: 401 | 403 }> {
  const token = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!cmsReady || !token) return { token: null, status: 401 };
  const yes = await rest<boolean>("rpc/am_i_owner", { token, body: {} }).catch(() => false);
  return yes === true ? { token, status: 200 } : { token: null, status: 403 };
}

export const isId = (s: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);
