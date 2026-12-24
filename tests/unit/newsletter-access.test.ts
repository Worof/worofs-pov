import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/** The real migrations on a throwaway Postgres: who may write, send and read the newsletter, and what a reader's links can do. */
const db = new PGlite();
const OWNER = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-0000000000ff";

async function as<T = Record<string, unknown>>(role: "anon" | "authenticated", sub: string | null, sql: string): Promise<T[]> {
  await db.exec(`select set_config('test.sub', '${sub ?? ""}', false); set role ${role};`);
  try {
    return (await db.query<T>(sql)).rows;
  } finally {
    await db.exec("reset role; select set_config('test.sub', '', false);");
  }
}
const owner = <T = Record<string, unknown>>(sql: string) => as<T>("authenticated", OWNER, sql);
const visitor = <T = Record<string, unknown>>(sql: string) => as<T>("anon", null, sql);
const status = async (email: string) => (await db.query<{ status: string }>(`select status from public.subscribers where email = '${email}'`)).rows[0]?.status;
let issue = "";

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

describe("contacts", () => {
  it("imports a long list at once, and skips who is there already", async () => {
    const values = Array.from({ length: 60 }, (_, i) => `('p${String(i).padStart(2, "0")}@example.com', 'Person ${i}', 'import')`).join(",");
    expect(await owner(`insert into public.subscribers(email, name, page) values ${values} returning id`)).toHaveLength(60);
    expect(await owner(`insert into public.subscribers(email, name, page) values ${values} on conflict do nothing returning id`)).toHaveLength(0);
    await db.exec("delete from public.subscribers where email > 'p03'");
  });
  it("never brings back someone who left through an import, only when they sign up themselves", async () => {
    await owner("update public.subscribers set status = 'unsubscribed', unsubscribed_at = now() where email = 'p00@example.com'");
    await owner("insert into public.subscribers(email, page) values ('p00@example.com', 'import') on conflict do nothing");
    expect(await status("p00@example.com")).toBe("unsubscribed");
    await visitor("insert into public.subscribers(email, page) values ('p00@example.com', '/')");
    expect(await status("p00@example.com")).toBe("active");
  });
  it("doesn't let a visitor set anything but the address", async () => {
    await expect(visitor("insert into public.subscribers(email, status) values ('x@example.com', 'unsubscribed')")).rejects.toThrow(/permission denied/);
    await expect(visitor("select token from public.subscribers")).rejects.toThrow(/permission denied/);
  });
});

describe("an issue", () => {
  it("can be written by the owner only", async () => {
    const add = "insert into public.newsletters(slug, subject, body) values ('first', 'First', 'Hello') returning id";
    await expect(visitor(add)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", OTHER, add)).rejects.toThrow(/row-level security/);
    issue = (await owner<{ id: string }>(add))[0]!.id;
    expect(await visitor("select slug from public.newsletters")).toEqual([]); // a draft
    await expect(owner("update public.newsletters set status = 'sent'")).rejects.toThrow(/permission denied/);
  });
  it("can be sent by the owner only", async () => {
    for (const call of [`newsletter_start('${issue}', '{}')`, `newsletter_claim('${issue}', 5)`, `newsletter_report('${issue}', '[]')`, `newsletter_retry('${issue}')`]) {
      await expect(visitor(`select * from public.${call}`)).rejects.toThrow(/permission denied/);
      await expect(as("authenticated", OTHER, `select * from public.${call}`)).rejects.toThrow(/Only the owner/);
    }
  });
  it("goes to each active contact once, survives a crash and closes itself", async () => {
    await owner("update public.subscribers set status = 'unsubscribed' where email = 'p01@example.com'");
    expect(await owner(`select public.newsletter_start('${issue}', '{https://a.example/,https://b.example/}') as n`)).toEqual([{ n: 2 }]);
    await expect(owner(`select public.newsletter_start('${issue}', '{}')`)).rejects.toThrow(/already been sent/);
    await expect(owner("update public.newsletters set body = 'Changed'")).rejects.toThrow(/already been sent/);
    await owner("update public.newsletters set on_site = true");

    const [one] = await owner<{ id: string; email: string; token: string }>(`select * from public.newsletter_claim('${issue}', 1)`);
    const [two] = await owner<{ id: string; email: string }>(`select * from public.newsletter_claim('${issue}', 9)`);
    expect([one!.email, two!.email]).toEqual(["p00@example.com", "p02@example.com"]);
    expect(await owner(`select * from public.newsletter_claim('${issue}', 9)`)).toEqual([]);
    await db.exec("update public.deliveries set claimed_at = now() - interval '6 minutes' where email = 'p02@example.com'");
    expect(await owner(`select * from public.newsletter_claim('${issue}', 9)`)).toHaveLength(1);

    const report = (id: string, s: string) => owner<{ n: number }>(`select public.newsletter_report('${issue}', '[{"id":"${id}","status":"${s}","error":"Mailbox full"}]') as n`);
    expect((await report(one!.id, "sent"))[0]!.n).toBe(1);
    expect((await report(two!.id, "failed"))[0]!.n).toBe(0);
    expect((await db.query("select status from public.newsletters")).rows).toEqual([{ status: "sent" }]);
    expect(await owner(`select public.newsletter_retry('${issue}') as n`)).toEqual([{ n: 1 }]);
    await owner(`select * from public.newsletter_claim('${issue}', 9)`);
    await report(two!.id, "sent");
    expect(await visitor("select slug, subject from public.newsletters")).toEqual([{ slug: "first", subject: "First" }]);
    await expect(visitor("select web_views from public.newsletters")).rejects.toThrow(/permission denied/);
  });
  it("drops someone who leaves while it is going out", async () => {
    const [b] = await owner<{ id: string }>("insert into public.newsletters(slug, subject, body) values ('second', 'Second', 'Hello') returning id");
    await owner(`select public.newsletter_start('${b!.id}', '{}')`);
    await owner("update public.subscribers set status = 'unsubscribed' where email = 'p02@example.com'");
    expect((await owner<{ email: string }>(`select * from public.newsletter_claim('${b!.id}', 9)`)).map((x) => x.email)).toEqual(["p00@example.com"]);
  });
});

describe("the links in an email", () => {
  it("count an opening and a click, and lead only to addresses from the issue", async () => {
    const id = (await db.query<{ id: string }>(`select id from public.deliveries where newsletter_id = '${issue}' and email = 'p00@example.com'`)).rows[0]!.id;
    await visitor(`select public.newsletter_opened('${id}')`);
    await visitor(`select public.newsletter_opened('${id}')`);
    expect(await visitor(`select public.newsletter_clicked('${id}', 2) as to`)).toEqual([{ to: "https://b.example/" }]);
    expect(await visitor(`select public.newsletter_clicked('${id}', 9) as to`)).toEqual([{ to: null }]);
    expect(await visitor(`select public.newsletter_clicked('${OTHER}', 1) as to`)).toEqual([{ to: null }]);
    expect(await owner(`select people, sent, opened, clicked, unsubscribed from public.newsletter_results where newsletter_id = '${issue}'`)).toEqual([{ people: 2, sent: 2, opened: 1, clicked: 1, unsubscribed: 0 }]);
    expect(await as("authenticated", OTHER, "select * from public.newsletter_results")).toEqual([]);
    for (const t of ["deliveries", "newsletter_results", "contact_results"]) await expect(visitor(`select * from public.${t}`)).rejects.toThrow(/permission denied/);
  });
  it("unsubscribe one person, even after the issue is deleted", async () => {
    const { rows } = await db.query<{ token: string }>("select token from public.subscribers where email = 'p00@example.com'");
    expect(await visitor(`select public.newsletter_unsubscribe('${OTHER}') as ok`)).toEqual([{ ok: false }]);
    await owner("delete from public.newsletters");
    expect(await visitor(`select public.newsletter_unsubscribe('${rows[0]!.token}') as ok`)).toEqual([{ ok: true }]);
    expect(await status("p00@example.com")).toBe("unsubscribed");
  });
});
