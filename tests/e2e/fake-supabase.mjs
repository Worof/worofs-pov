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
let flows = [];
let runs = [];
const steps = [];
let clockAt = null;
const person = (p) => ({ tags: [], id: randomUUID(), token: randomUUID(), name: "", status: "active", page: "", unsubscribed_at: null, created_at: new Date().toISOString(), ...p });
/** Long lists are asked for a page at a time. */
const page = (req, list) => { const at = Number(new URL(req.url, "http://x").searchParams.get("offset") ?? 0); return list.slice(at, at + Number(new URL(req.url, "http://x").searchParams.get("limit") ?? 1e9)); };
const files = new Map();
/** Puts someone into every automation that is on and starts this way. */
const enroll = (flow, p) => { if (runs.some((r) => r.automation_id === flow.id && r.person === p.id)) return 0; runs.unshift({ id: randomUUID(), automation_id: flow.id, person: p.id, status: "active", step: flow.steps[0]?.id ?? null, due_at: new Date().toISOString(), context: {}, reason: "", started_at: new Date().toISOString(), ended_at: null }); return 1; };
const happened = (type, p, fits = () => true) => flows.filter((f) => f.status === "on" && f.trigger.type === type && fits(f.trigger)).forEach((f) => enroll(f, p));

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
    if (!owner) { const { email, page } = json(); if (req.method !== "POST") return send(401, { code: "42501", message: "permission denied" }); if (!people.some((p) => p.email === email)) { people.unshift(person({ email, page })); happened("subscribed", people[0]); } return send(201); }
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
    if (call === "opened") { if (d) { d.opened_at ??= now; d.opens++; const r = runs.find((x) => x.id === d.run_id); if (r?.context.waiting) r.due_at = now; } return send(204); }
    if (call === "clicked") { const to = (d?.links ?? issues.find((i) => i.id === d?.newsletter_id)?.links)?.[a.link - 1] ?? null; if (to) { d.opened_at ??= now; d.opens ||= 1; if (!d.clicked.includes(a.link)) d.clicked.push(a.link); } return send(200, to); }
    if (call === "unsubscribe") { const p = people.find((x) => x.token === a.reader); if (p) { p.status = "unsubscribed"; p.unsubscribed_at = now; if (d) d.unsubscribed_at = now; } return send(200, !!p); }
    if (call === "viewed") { const i = issues.find((x) => x.slug === a.issue); if (i) i.web_views++; return send(204); }
  }

  // Automations: the same calls as supabase/migrations/20261224080000_automations.sql, without its rules.
  if (url.pathname === "/rest/v1/automations") {
    if (!owner) return send(401, { code: "42501", message: "permission denied" });
    const id = url.searchParams.get("id")?.replace("eq.", ""), single = req.headers.accept?.includes("pgrst.object"), reply = (list) => send(200, single ? list[0] : list);
    if (req.method === "GET") return reply(flows);
    if (req.method === "POST") { const added = { id: randomUUID(), updated_at: new Date().toISOString(), ...json() }; flows.unshift(added); return reply([added]); }
    if (req.method === "PATCH") { flows = flows.map((f) => (f.id === id ? { ...f, ...json() } : f)); return reply(flows.filter((f) => f.id === id)); }
    const gone = flows.filter((f) => f.id === id);
    flows = flows.filter((f) => f.id !== id);
    return reply(gone);
  }
  if (/^\/rest\/v1\/automation_(results|steps|runs)$/.test(url.pathname)) {
    if (!owner) return send(401, {});
    const id = url.searchParams.get("automation_id")?.replace("eq.", ""), what = url.pathname.split("_")[1];
    if (what === "steps") return send(200, steps.filter((s) => s.automation_id === id));
    if (what === "runs") return send(200, runs.filter((r) => r.automation_id === id).map((r) => ({ ...r, subscribers: people.find((p) => p.id === r.person) ?? null })));
    return send(200, flows.map((f) => { const r = runs.filter((x) => x.automation_id === f.id), d = mail.filter((x) => x.automation_id === f.id); return { automation_id: f.id, entered: r.length, active: r.filter((x) => x.status === "active").length, finished: r.filter((x) => x.status === "done").length, sent: d.filter((x) => x.status === "sent").length, opened: d.filter((x) => x.opened_at).length, clicked: d.filter((x) => x.clicked.length).length }; }));
  }
  const auto = /^\/rest\/v1\/rpc\/automation_(\w+)$/.exec(url.pathname)?.[1];
  if (auto) {
    const a = json(), now = new Date().toISOString(), run = runs.find((r) => r.id === a.run);
    if (["connect", "seen", "add", "stop"].includes(auto) ? !owner : !a.key) return send(401, { code: "42501", message: "Not the runner" });
    if (auto === "connect") return send(204);
    if (auto === "seen") return send(200, clockAt);
    if (auto === "clocks") return send(200, []);
    if (auto === "fire") return send(200, 0);
    if (auto === "add") { const f = flows.find((x) => x.id === a.automation); return send(200, people.filter((p) => p.status === "active" && (!a.address || p.email === a.address) && (!a.with_tag || p.tags.includes(a.with_tag))).reduce((n, p) => n + enroll(f, p), 0)); }
    if (auto === "stop") { Object.assign(run, { status: "stopped", reason: "Stopped by you", ended_at: now }); return send(204); }
    if (auto === "claim") {
      const due = runs.filter((r) => r.status === "active" && r.due_at <= now && flows.find((f) => f.id === r.automation_id)?.status === "on").slice(0, a.how_many);
      return send(200, due.map((r) => { r.due_at = new Date(Date.now() + 3e5).toISOString(); const f = flows.find((x) => x.id === r.automation_id), p = people.find((x) => x.id === r.person), d = mail.filter((x) => x.email === p.email && x.status === "sent"), last = d.filter((x) => x.run_id === r.id).at(-1); return { id: r.id, automation: f.id, name: f.name, step: r.step, context: r.context, steps: f.steps, options: f.options, trigger: f.trigger, started_at: r.started_at, person: p, facts: { opened: !!last?.opened_at, clicked: !!last?.clicked.length, received: d.length, read: d.filter((x) => x.opened_at).length } }; }));
    }
    if (auto === "email") { let d = mail.find((x) => x.run_id === a.run && x.step === a.at_step); if (!d) mail.push(d = { id: randomUUID(), automation_id: run.automation_id, run_id: run.id, step: a.at_step, links: a.targets, email: people.find((p) => p.id === run.person).email, status: "sending", error: "", opened_at: null, opens: 0, clicked: [], unsubscribed_at: null }); return send(200, { id: d.id, status: d.status }); }
    if (auto === "emailed") { Object.assign(mail.find((d) => d.id === a.delivery), { status: a.result, error: a.problem }); return send(204); }
    if (auto === "move") {
      const c = a.change, p = people.find((x) => x.id === run.person);
      if (run.status !== "active" || run.step !== a.from_step) return send(200, false);
      if (c.outcome && a.from_step) { const s = steps.find((x) => x.automation_id === run.automation_id && x.step === a.from_step && x.outcome === c.outcome); if (s) s.n++; else steps.push({ automation_id: run.automation_id, step: a.from_step, outcome: c.outcome, n: 1 }); }
      if ("step" in c) run.step = c.step;
      if (c.context) run.context = c.context;
      if (c.due) run.due_at = c.due;
      if ("reason" in c) run.reason = c.reason;
      if (c.tag) p.tags = [...new Set([...p.tags, c.tag.toLowerCase()])];
      if (c.untag) p.tags = p.tags.filter((t) => t !== c.untag.toLowerCase());
      if (c.end) Object.assign(run, { status: c.as ?? "done", ended_at: now });
      return send(200, true);
    }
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
