import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/** Runs the real migration on a throwaway Postgres and tries to break in. Only the parts of Supabase it touches are stubbed. */
const db = new PGlite();
const OWNER = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-0000000000ff";

async function as<T>(role: "anon" | "authenticated", sub: string | null, sql: string): Promise<T[]> {
  await db.exec(`select set_config('test.sub', '${sub ?? ""}', false); set role ${role};`);
  try {
    return (await db.query<T>(sql)).rows;
  } finally {
    await db.exec("reset role");
  }
}
const add = "insert into public.entries(type, slug, status) values ('photo', gen_random_uuid()::text, 'published') returning slug";
const upload = "insert into storage.objects(bucket_id, name) values ('media', 'x') returning name";

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage; grant usage on schema auth, storage, public to anon, authenticated;
    create table auth.users(id uuid primary key, email text unique, email_confirmed_at timestamptz, confirmation_sent_at timestamptz, deleted_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.sub', true), '')::uuid $$;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
  `);
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await db.exec(`insert into public.entries(type, slug, status) values ('photo', 'live', 'published'), ('photo', 'secret', 'draft');`);
}, 60_000);

describe("who can do what", () => {
  it("lets a visitor read published entries and nothing else", async () => {
    expect(await as("anon", null, "select slug from public.entries")).toEqual([{ slug: "live" }]);
    for (const sql of [add, "update public.entries set status = 'published'", "delete from public.entries", upload, "select public.am_i_owner()"]) await expect(as("anon", null, sql)).rejects.toThrow();
  });
  it("gives a signed-in stranger nothing", async () => {
    expect(await as("authenticated", OTHER, "select slug from public.entries")).toEqual([]);
    expect(await as("authenticated", OTHER, "select public.am_i_owner() as yes")).toEqual([{ yes: false }]);
    expect(await as("authenticated", OTHER, "update public.entries set slug = 'mine' returning slug")).toEqual([]);
    expect(await as("authenticated", OTHER, "delete from public.entries returning slug")).toEqual([]);
    await expect(as("authenticated", OTHER, add)).rejects.toThrow(/row-level security/);
    await expect(as("authenticated", OTHER, upload)).rejects.toThrow(/row-level security/);
  });
  it("refuses accounts for anyone but the owner", async () => {
    await expect(db.exec(`insert into auth.users(id, email) values ('${OTHER}', 'stranger@example.com')`)).rejects.toThrow(/one owner/);
  });
  it("ignores someone who signs up with the owner’s address", async () => {
    await db.exec(`insert into auth.users(id, email, email_confirmed_at, confirmation_sent_at) values ('${OWNER}', 'worofyousef@gmail.com', now(), now())`);
    expect(await as("authenticated", OWNER, "select public.am_i_owner() as yes")).toEqual([{ yes: false }]);
    await db.exec("delete from auth.users");
  });
  it("lets anyone subscribe, and nobody but the owner see who did", async () => {
    const join = (email: string) => as("anon", null, `insert into public.subscribers(email, page) values ('${email}', '/pov')`);
    await join("Reader@Example.com ");
    await join("reader@example.com"); // again: no error, so the form gives nothing away
    await expect(join("not an email")).rejects.toThrow();
    for (const sql of ["select * from public.subscribers", "delete from public.subscribers", "update public.subscribers set email = 'x@y.zz'", "insert into public.subscribers(email, created_at) values ('a@b.co', '2000-01-01')"]) await expect(as("anon", null, sql)).rejects.toThrow(/permission denied/);
    expect(await as("authenticated", OTHER, "select * from public.subscribers")).toEqual([]);
    expect(await as("authenticated", OTHER, "delete from public.subscribers returning id")).toEqual([]);
    expect((await db.query("select email from public.subscribers")).rows).toEqual([{ email: "reader@example.com" }]);
  });
  it("refuses a flood of sign-ups", async () => {
    const flood = async () => { for (let i = 0; i < 25; i++) await as("anon", null, `insert into public.subscribers(email) values ('bot${i}@example.com')`); };
    await expect(flood()).rejects.toThrow(/Too many/);
  });
  it("lets anyone leave a message, and nobody but the owner read it", async () => {
    const leave = (email: string, message = "Hello") => as("anon", null, `insert into public.messages(name, email, message, about) values (' Reader ', '${email}', '${message}', '')`);
    await leave("Friend@Example.com");
    await expect(leave("not an email")).rejects.toThrow();
    await expect(leave("a@b.co", " ")).rejects.toThrow();
    for (const sql of ["select * from public.messages", "delete from public.messages", "update public.messages set read = true", "insert into public.messages(name, email, message, read) values ('a', 'a@b.co', 'x', true)"]) await expect(as("anon", null, sql)).rejects.toThrow();
    expect(await as("authenticated", OTHER, "select * from public.messages")).toEqual([]);
    expect(await as("authenticated", OTHER, "update public.messages set read = true returning id")).toEqual([]);
    expect(await as("authenticated", OTHER, "delete from public.messages returning id")).toEqual([]);
    await expect(as("authenticated", OTHER, "update public.messages set message = 'changed'")).rejects.toThrow();
    expect((await db.query("select name, email, read from public.messages")).rows).toEqual([{ name: "Reader", email: "friend@example.com", read: false }]);
    for (let i = 0; i < 4; i++) await leave("friend@example.com");
    await expect(leave("friend@example.com")).rejects.toThrow(/Too many/);
  });
  it("lets the owner do everything", async () => {
    await db.exec(`insert into auth.users(id, email, email_confirmed_at) values ('${OWNER}', 'worofyousef@gmail.com', now())`);
    expect(await as("authenticated", OWNER, "select slug from public.entries")).toHaveLength(2);
    expect(await as("authenticated", OWNER, add)).toHaveLength(1);
    expect(await as("authenticated", OWNER, upload)).toHaveLength(1);
    expect(await as("authenticated", OWNER, "delete from public.entries where slug = 'secret' returning slug")).toHaveLength(1);
    expect(await as("authenticated", OWNER, "select email from public.subscribers where email = 'reader@example.com'")).toHaveLength(1);
    expect(await as("authenticated", OWNER, "delete from public.subscribers where email = 'reader@example.com' returning id")).toHaveLength(1);
    expect(await as("authenticated", OWNER, "update public.messages set read = true returning id")).toHaveLength(5);
    expect(await as("authenticated", OWNER, "delete from public.messages returning id")).toHaveLength(5);
  });
});
