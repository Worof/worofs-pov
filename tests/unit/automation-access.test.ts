import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/** The automation rules on a throwaway Postgres. */
const db = new PGlite();
const OWNER = "00000000-0000-4000-8000-000000000001";
const KEY = "runner-key";
type Row = Record<string, unknown>;

async function as<T = Row>(role: "anon" | "authenticated", sub: string, sql: string): Promise<T[]> {
  await db.exec(`select set_config('test.sub', '${sub}', false); set role ${role};`);
  try { return (await db.query<T>(sql)).rows; } finally { await db.exec("reset role; select set_config('test.sub', '', false);"); }
}
const owner = <T = Row>(sql: string) => as<T>("authenticated", OWNER, sql);
const site = <T = Row>(sql: string) => as<T>("anon", "", sql);
const raw = async <T = Row>(sql: string) => (await db.query<T>(sql)).rows;
const step = (id: string) => ({ id, type: "email" });
async function make(name: string, trigger: object, options: object = {}, status = "on") {
  return (await owner<{ id: string }>(`insert into public.automations(name, status, trigger, steps, options) values ('${name}', '${status}', '${JSON.stringify(trigger)}', '${JSON.stringify([step("a"), step("b")])}', '${JSON.stringify(options)}') returning id`))[0]!.id;
}
const inside = async (id: string) => (await raw<{ email: string; status: string }>(`select s.email, r.status from public.automation_runs r join public.subscribers s on s.id = r.subscriber_id where automation_id = '${id}' order by r.started_at, s.email`)).map((r) => `${r.email.split("@")[0]}:${r.status}`);
const claim = async (n = 9) => (await site<{ x: { id: string; step: string; person: Row; facts: Row; context: Row }[] }>(`select public.automation_claim('${KEY}', ${n}) as x`))[0]!.x;
const move = async (run: string, from: string, change: object) => (await site<{ ok: boolean }>(`select public.automation_move('${KEY}', '${run}', '${from}', '${JSON.stringify(change)}') as ok`))[0]!.ok;

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage; grant usage on schema auth, storage, public to anon, authenticated;
    create table auth.users(id uuid primary key, email text unique, email_confirmed_at timestamptz, confirmation_sent_at timestamptz, deleted_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.sub', true), '')::uuid $$;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `);
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await db.exec(`insert into auth.users(id, email, email_confirmed_at) values ('${OWNER}', 'worofyousef@gmail.com', now())`);
}, 60_000);

describe("who may run automations", () => {
  it("is the site the owner connected, and nobody else", async () => {
    await expect(site(`select public.automation_claim('${KEY}', 1)`)).rejects.toThrow(/Not the runner/);
    await expect(site(`select public.automation_connect('${"0".repeat(64)}', 'https://evil.example')`)).rejects.toThrow(/permission denied/);
    await owner(`select public.automation_connect('${createHash("sha256").update(KEY).digest("hex")}', 'https://site.example')`);
    expect(await claim()).toEqual([]);
    for (const call of [`automation_claim('wrong', 1)`, `automation_clocks('')`, `automation_move('x', '${OWNER}', 'a', '{}')`]) await expect(site(`select public.${call}`)).rejects.toThrow(/Not the runner/);
  });
  it("keeps designs and people to the owner", async () => {
    for (const t of ["automations", "automation_runs", "automation_log", "automation_results", "automation_steps"]) {
      await expect(site(`select * from public.${t}`)).rejects.toThrow(/permission denied/);
      expect(await as("authenticated", "00000000-0000-4000-8000-0000000000ff", `select * from public.${t}`)).toEqual([]);
    }
    await expect(as("authenticated", "00000000-0000-4000-8000-0000000000ff", "insert into public.automations(name) values ('x')")).rejects.toThrow(/row-level security/);
  });
});

describe("what starts one", () => {
  it("a sign-up, once per person, but not an import and not while it is off", async () => {
    const welcome = await make("Welcome", { type: "subscribed" }), blog = await make("From the blog", { type: "subscribed", page: "/pov" }), off = await make("Off", { type: "subscribed" }, {}, "draft"), added = await make("Added", { type: "added" });
    await site("insert into public.subscribers(email, page) values ('mona@example.com', '/pov/x')");
    await site("insert into public.subscribers(email, page) values ('ali@example.com', '/')");
    await owner("insert into public.subscribers(email, page) values ('sara@example.com', 'import')");
    expect([await inside(welcome), await inside(blog), await inside(off), await inside(added)]).toEqual([["mona:active", "ali:active"], ["mona:active"], [], ["sara:active"]]);
    await owner("delete from public.automations");
  });
  it("a tag, and two that set each other off don't run away", async () => {
    const vip = await make("VIP", { type: "tagged", tag: " VIP " }, { again: true });
    await owner("update public.subscribers set tags = '{vip}' where email = 'mona@example.com'");
    await owner("update public.subscribers set tags = '{vip,x}' where email = 'mona@example.com'");
    expect(await inside(vip)).toEqual(["mona:active"]);
    const [run] = await claim();
    await move(run!.id, "a", { end: true });
    await owner("update public.subscribers set tags = '{}'"); await owner("update public.subscribers set tags = '{vip}' where email = 'mona@example.com'");
    expect(await inside(vip)).toEqual(["mona:done"]);
    await db.exec("update public.automation_runs set started_at = now() - interval '2 hours'");
    await owner("update public.subscribers set tags = '{}'"); await owner("update public.subscribers set tags = '{vip}' where email = 'mona@example.com'");
    expect(await inside(vip)).toEqual(["mona:done", "mona:active"]);
    await owner("delete from public.automations");
  });
  it("a new blog post, once, however often it is unpublished", async () => {
    const post = await make("Post", { type: "post" });
    await owner("insert into public.entries(type, slug, status, data) values ('post', 'river', 'draft', '{\"title\":\"River\"}')");
    expect(await inside(post)).toEqual([]);
    await owner("update public.entries set status = 'published' where slug = 'river'");
    expect(await inside(post)).toHaveLength(3);
    expect((await claim())[0]!.context).toMatchObject({ post: { title: "River", slug: "river" } });
    await owner("delete from public.automation_runs").catch(() => {});
    await db.exec("delete from public.automation_runs");
    await owner("update public.entries set status = 'draft' where slug = 'river'"); await owner("update public.entries set status = 'published' where slug = 'river'");
    expect(await inside(post)).toEqual([]);
    await owner("delete from public.automations");
  });
  it("the clock, never twice for the same moment, and by tag", async () => {
    const weekly = await make("Weekly", { type: "repeat", tag: "vip" });
    const fire = async (id: string, at: string) => (await site<{ n: number }>(`select public.automation_fire('${KEY}', '${id}', '${at}', '2026-12-24') as n`))[0]!.n;
    expect(await fire(weekly, "2026-12-24T09:00Z")).toBe(1);
    expect(await fire(weekly, "2026-12-24T09:00Z")).toBe(0);
    const year = await make("Year", { type: "anniversary" });
    await db.exec("update public.subscribers set created_at = '2024-12-24T10:00Z' where email = 'ali@example.com'");
    expect(await fire(year, "2026-12-24T09:00Z")).toBe(1);
    expect(await inside(year)).toEqual(["ali:active"]);
    const quiet = await make("Quiet", { type: "quiet", days: 30 });
    await db.exec("insert into public.deliveries(subscriber_id, email, status, sent_at, opened_at) select id, email, 'sent', now() - interval '40 days', case when email like 'ali%' then now() - interval '2 days' end from public.subscribers where email < 'n'");
    expect(await fire(quiet, "2026-12-24T09:00Z")).toBe(1);
    expect(await inside(quiet)).toEqual(["mona:active"]);
    await owner("delete from public.automations"); await db.exec("delete from public.deliveries");
  });
});

describe("a run", () => {
  it("is taken by one caller, remembers what it did, and an email is prepared once", async () => {
    const id = await make("Run", { type: "manual" });
    await expect(site(`select public.automation_add('${id}')`)).rejects.toThrow(/permission denied/);
    expect(await owner(`select public.automation_add('${id}', '', 'mona@example.com') as n`)).toEqual([{ n: 1 }]);
    const [run] = await claim();
    expect(run).toMatchObject({ step: "a", person: { email: "mona@example.com" }, facts: { opened: false, received: 0 } });
    expect(await claim()).toEqual([]);
    const email = () => site<{ d: { id: string; status: string } }>(`select public.automation_email('${KEY}', '${run!.id}', 'a', '{https://a.example/}') as d`);
    const [first] = await email();
    await site(`select public.automation_emailed('${KEY}', '${first!.d.id}', 'sent', '')`);
    expect((await email())[0]!.d).toEqual({ id: first!.d.id, status: "sent" });

    // It moves on to a step that waits for a click, and the click wakes it.
    expect(await move(run!.id, "a", { step: "b", outcome: "sent", due: "2030-01-01T00:00Z", context: { waiting: "b" } })).toBe(true);
    expect(await move(run!.id, "a", { step: "b" })).toBe(false);
    expect(await claim()).toEqual([]);
    expect(await site(`select public.newsletter_clicked('${first!.d.id}', 1) as to`)).toEqual([{ to: "https://a.example/" }]);
    const [awake] = await claim();
    expect(awake).toMatchObject({ step: "b", facts: { opened: true, clicked: true } });
    await move(awake!.id, "b", { end: true, outcome: "yes", tag: " Reader " });
    expect(await raw("select tags from public.subscribers where email = 'mona@example.com'")).toEqual([{ tags: ["vip", "reader"] }]);
    expect(await owner(`select entered, active, finished, sent, clicked from public.automation_results`)).toEqual([{ entered: 1, active: 0, finished: 1, sent: 1, clicked: 1 }]);
    expect(await owner(`select step, outcome, n from public.automation_steps order by step`)).toEqual([{ step: "a", outcome: "sent", n: 1 }, { step: "b", outcome: "yes", n: 1 }]);
    expect(await owner("select * from public.newsletter_results")).toEqual([]);
  });
  it("stops when the person leaves, and waits while the automation is paused", async () => {
    const [{ id }] = await raw<{ id: string }>("select id from public.automations") as [{ id: string }];
    await owner(`select public.automation_add('${id}', '', 'ali@example.com')`);
    await owner("update public.automations set status = 'paused'");
    expect(await claim()).toEqual([]);
    await owner("update public.automations set status = 'on'");
    await owner("update public.subscribers set status = 'unsubscribed' where email = 'ali@example.com'");
    expect(await claim()).toEqual([]);
    expect(await inside(id)).toEqual(["mona:done", "ali:stopped"]);
    expect(await owner(`select public.automation_add('${id}', '', 'ali@example.com') as n`)).toEqual([{ n: 0 }]);
  });
});
