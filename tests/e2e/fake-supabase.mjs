/** A stand-in for the few Supabase calls the site makes, kept in memory. The real access rules are tested in tests/unit/access.test.ts. */
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

const OWNER = { id: randomUUID(), aud: "authenticated", role: "authenticated", email: "owner@example.com", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
const PASSWORD = "correct horse battery";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const TOKEN = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: OWNER.id, role: "authenticated", exp: 4102444800 })}.${b64("signature")}`;
let rows = [];
let people = [];
let issues = [];
const mail = [];
const outbox = [];
const person = (p) => ({ id: randomUUID(), token: randomUUID(), name: "", status: "active", page: "", unsubscribed_at: null, created_at: new Date().toISOString(), ...p });
/** Long lists are asked for a page at a time. */
const page = (req, list) => { const at = Number(new URL(req.url, "http://x").searchParams.get("offset") ?? 0); return list.slice(at, at + Number(new URL(req.url, "http://x").searchParams.get("limit") ?? 1e9)); };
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

  if (url.pathname === "/rest/v1/subscribers") {
    if (!owner) { const { email, page } = json(); if (req.method !== "POST") return send(401, { code: "42501", message: "permission denied" }); if (!people.some((p) => p.email === email)) people.unshift(person({ email, page })); return send(201); }
    const id = url.searchParams.get("id")?.replace("eq.", "");
    if (req.method === "GET") return send(200, page(req, people));
    if (req.method === "POST") { const added = json().filter((n) => !people.some((p) => p.email === n.email)).map(person); people.unshift(...added); return send(201, added); }
    if (req.method === "PATCH") { people = people.map((p) => (p.id === id ? { ...p, ...json() } : p)); return send(200, people.filter((p) => p.id === id)); }
    const gone = people.filter((p) => p.id === id);
    people = people.filter((p) => p.id !== id);
    return send(200, gone);
  }

  // The newsletter: the same calls as supabase/migrations/20261224060000_newsletter_sending.sql, without its rules.
  if (url.pathname === "/rest/v1/newsletters") {
    const id = url.searchParams.get("id")?.replace("eq.", ""), slug = url.searchParams.get("slug")?.replace("eq.", "");
    const single = req.headers.accept?.includes("pgrst.object"), reply = (list) => send(200, single ? list[0] : list);
    if (req.method === "GET") return reply(page(req, issues.filter((i) => (owner || (i.status !== "draft" && i.on_site)) && (!id || i.id === id) && (!slug || i.slug === slug))));
    if (!owner) return send(401, { code: "42501", message: "permission denied" });
    if (req.method === "POST") { const added = { id: randomUUID(), status: "draft", links: [], web_views: 0, sent_at: null, updated_at: new Date().toISOString(), ...json() }; issues.unshift(added); return reply([added]); }
    if (req.method === "PATCH") { issues = issues.map((i) => (i.id === id ? { ...i, ...json() } : i)); return reply(issues.filter((i) => i.id === id)); }
    const gone = issues.filter((i) => i.id === id);
    issues = issues.filter((i) => i.id !== id);
    return reply(gone);
  }
  if (url.pathname === "/rest/v1/deliveries") return owner ? send(200, page(req, mail.filter((d) => d.newsletter_id === url.searchParams.get("newsletter_id")?.replace("eq.", "")))) : send(401, {});
  if (url.pathname === "/rest/v1/contact_results") return owner ? send(200, page(req, people.map((p) => { const d = mail.filter((x) => x.email === p.email && x.status === "sent"); return { subscriber_id: p.id, sent: d.length, opened: d.filter((x) => x.opened_at).length, clicked: d.filter((x) => x.clicked.length).length }; }).filter((x) => x.sent))) : send(401, {});
  if (url.pathname === "/rest/v1/newsletter_results") return owner ? send(200, page(req, issues.map((i) => { const d = mail.filter((x) => x.newsletter_id === i.id), n = (f) => d.filter(f).length; return { newsletter_id: i.id, people: d.length, sent: n((x) => x.status === "sent"), waiting: n((x) => /queued|sending/.test(x.status)), failed: n((x) => x.status === "failed"), opened: n((x) => x.opened_at), clicked: n((x) => x.clicked.length), unsubscribed: n((x) => x.unsubscribed_at) }; }).filter((x) => x.people))) : send(401, {});
  const call = /^\/rest\/v1\/rpc\/newsletter_(\w+)$/.exec(url.pathname)?.[1];
  if (call) {
    const a = json(), issue = issues.find((i) => i.id === a.issue), now = new Date().toISOString();
    if (["start", "claim", "report", "retry"].includes(call) && !owner) return send(401, { code: "42501", message: "permission denied" });
    if (call === "start") {
      mail.push(...people.filter((p) => p.status === "active").map((p) => ({ id: randomUUID(), newsletter_id: issue.id, email: p.email, status: "queued", error: "", opened_at: null, opens: 0, clicked: [], unsubscribed_at: null })));
      Object.assign(issue, { status: "sending", sent_at: now, links: a.targets });
      return send(200, 1);
    }
    if (call === "claim") { const next = mail.filter((d) => d.newsletter_id === issue.id && d.status === "queued").slice(0, a.how_many); next.forEach((d) => { d.status = "sending"; }); return send(200, next.map((d) => { const p = people.find((x) => x.email === d.email); return { id: d.id, email: d.email, name: p?.name ?? "", token: p?.token ?? d.id }; })); }
    if (call === "report") { for (const r of a.results) Object.assign(mail.find((d) => d.id === r.id), { status: r.status, error: r.error ?? "" }); const left = mail.filter((d) => d.newsletter_id === issue.id && /queued|sending/.test(d.status)).length; if (!left) issue.status = "sent"; return send(200, left); }
    if (call === "retry") { mail.forEach((d) => { if (d.newsletter_id === issue.id && d.status === "failed") d.status = "queued"; }); issue.status = "sending"; return send(200, 1); }
    const d = mail.find((x) => x.id === a.delivery);
    if (call === "opened") { if (d) { d.opened_at ??= now; d.opens++; } return send(204); }
    if (call === "clicked") { const to = issues.find((i) => i.id === d?.newsletter_id)?.links[a.link - 1] ?? null; if (to) { d.opened_at ??= now; d.opens ||= 1; if (!d.clicked.includes(a.link)) d.clicked.push(a.link); } return send(200, to); }
    if (call === "unsubscribe") { const p = people.find((x) => x.token === a.reader); if (p) { p.status = "unsubscribed"; p.unsubscribed_at = now; if (d) d.unsubscribed_at = now; } return send(200, !!p); }
    if (call === "viewed") { const i = issues.find((x) => x.slug === a.issue); if (i) i.web_views++; return send(204); }
  }

  // Brevo, the service that delivers the emails. /brevo/outbox shows a test what was sent.
  if (url.pathname === "/brevo/account") return send(200, { plan: [{ type: "free", creditsType: "sendLimit", credits: 300 }] });
  if (url.pathname === "/brevo/senders") return send(200, { senders: [{ email: "worofyousef@gmail.com", active: true }] });
  if (url.pathname === "/brevo/smtp/email") {
    if (req.headers["api-key"] !== "test-key") return send(401, { message: "Key not found", code: "unauthorized" });
    const m = json();
    if (m.to[0].email.startsWith("bounce")) return send(400, { code: "invalid_parameter", message: "email is not valid in to" });
    outbox.push(m);
    return send(201, { messageId: "<1@test>" });
  }
  if (url.pathname === "/brevo/outbox") return send(200, outbox);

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
