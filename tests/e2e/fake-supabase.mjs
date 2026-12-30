/** A stand-in for the few Supabase calls the site makes, kept in memory. The real access rules are tested in tests/unit/access.test.ts. */
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

const OWNER = { id: randomUUID(), aud: "authenticated", role: "authenticated", email: "owner@example.com", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
const PASSWORD = "correct horse battery";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const TOKEN = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: OWNER.id, role: "authenticated", exp: 4102444800 })}.${b64("signature")}`;
let rows = [];
let messages = [];
const files = new Map();

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  const json = () => JSON.parse(body.toString() || "null");
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
  const send = (status, data) => { res.writeHead(status, { ...cors, "content-type": "application/json" }); res.end(data === undefined ? "" : JSON.stringify(data)); };
  const owner = req.headers.authorization === `Bearer ${TOKEN}`;
  if (req.method === "OPTIONS") return send(204);

  if (url.pathname === "/health") return send(200, {});
  if (url.pathname === "/auth/v1/token") {
    const { email, password } = json();
    if (email !== OWNER.email || password !== PASSWORD) return send(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
    return send(200, { access_token: TOKEN, token_type: "bearer", expires_in: 3600, expires_at: 4102444800, refresh_token: "r", user: OWNER });
  }
  if (url.pathname.startsWith("/auth/v1/")) return send(owner ? 200 : 401, owner ? OWNER : {});
  if (url.pathname === "/rest/v1/rpc/am_i_owner") return send(owner ? 200 : 401, owner);

  if (url.pathname === "/rest/v1/entries") {
    const id = url.searchParams.get("id")?.replace("eq.", "");
    const single = req.headers.accept?.includes("pgrst.object");
    const reply = (list) => send(200, single ? list[0] : list);
    if (req.method === "GET") return reply(rows.filter((r) => owner || r.status === "published").sort((a, b) => a.position - b.position));
    if (!owner) return send(401, { code: "42501", message: "row-level security" });
    if (req.method === "POST") {
      const added = [json()].flat().map((r) => ({ ...r, id: randomUUID() }));
      if (added.some((a) => rows.some((r) => r.type === a.type && r.slug === a.slug))) return send(409, { code: "23505", message: "duplicate" });
      rows.push(...added);
      return reply(added);
    }
    if (req.method === "PATCH") { rows = rows.map((r) => (r.id === id ? { ...r, ...json() } : r)); return reply(rows.filter((r) => r.id === id)); }
    if (req.method === "DELETE") { const gone = rows.filter((r) => r.id === id); rows = rows.filter((r) => r.id !== id); return reply(gone); }
  }

  if (url.pathname === "/rest/v1/messages") {
    const id = url.searchParams.get("id")?.replace("eq.", "");
    if (req.method === "POST") { messages.unshift({ id: randomUUID(), read: false, created_at: new Date().toISOString(), ...json() }); return send(201); }
    if (!owner) return send(401, { code: "42501", message: "row-level security" });
    if (req.method === "PATCH") messages = messages.map((m) => (m.id === id ? { ...m, ...json() } : m));
    const found = messages.filter((m) => !id || m.id === id);
    if (req.method === "DELETE") messages = messages.filter((m) => m.id !== id);
    return send(200, found);
  }

  const file = /^\/storage\/v1\/object\/(?:public\/)?media\/(.+)$/.exec(url.pathname)?.[1];
  if (file && req.method === "POST") {
    if (!owner) return send(403, { message: "row-level security" });
    const type = /content-type: (image\/\w+)/i.exec(body.toString("latin1"))?.[1] ?? req.headers["content-type"];
    const start = body.indexOf("RIFF");
    files.set(file, { type, data: start > 0 ? body.subarray(start) : body });
    return send(200, { Id: randomUUID(), Key: `media/${file}` });
  }
  if (file && files.has(file)) { const f = files.get(file); res.writeHead(200, { ...cors, "content-type": f.type }); return res.end(f.data); }
  send(404, {});
}).listen(54399);
