import type { SupabaseClient } from "@supabase/supabase-js";
import type { Delivery, Newsletter, NewsletterDraft, NewsletterResults } from "@/domain/newsletter";
import type { NewContact, Subscriber } from "@/domain/subscriber";
import { StudioError } from "../store";

export interface SendingState {
  ready: boolean;
  problem?: string;
  from?: string;
  left?: number;
}
export interface ContactResults { subscriber_id: string; sent: number; opened: number; clicked: number }

/** What the Newsletter area needs from a backend. */
export interface NewsletterStore {
  issues(): Promise<Newsletter[]>;
  results(): Promise<NewsletterResults[]>;
  save(draft: NewsletterDraft, id?: string): Promise<Newsletter>;
  showOnSite(id: string, on: boolean): Promise<void>;
  remove(id: string): Promise<void>;
  deliveries(id: string): Promise<Delivery[]>;
  contacts(): Promise<Subscriber[]>;
  contactResults(): Promise<ContactResults[]>;
  addContacts(people: readonly NewContact[], tags?: readonly string[]): Promise<number>;
  describe(id: string, about: { name: string; tags: readonly string[] }): Promise<void>;
  unsubscribe(id: string): Promise<void>;
  removeContact(id: string): Promise<void>;
  sending(): Promise<SendingState>;
  test(id: string): Promise<string>;
  start(id: string): Promise<void>;
  retry(id: string): Promise<void>;
  /** Sends to the next few people. */
  next(id: string): Promise<{ left: number; paused?: string }>;
}

const PAGE = 1000;
type Answer<T> = { data: T | null; error: { code?: string; message: string } | null };

export function newsletterStore(db: SupabaseClient, token: () => Promise<string | undefined>): NewsletterStore {
  const check = <T>({ data, error }: Answer<T>): T => {
    if (error?.code === "23505") throw new StudioError("Another issue already uses this address. Change it and save again.");
    if (error?.code === "42501" || error?.code === "PGRST301") throw new StudioError("You’re no longer signed in. Sign in again and try once more.");
    if (error && ["PGRST205", "42P01", "42703"].includes(error.code ?? "")) throw new StudioError("One step is left: the newsletter tables aren’t in your database yet. Run supabase/migrations/20261224060000_newsletter_sending.sql once in the Supabase SQL editor.");
    if (error && /already been sent/.test(error.message)) throw new StudioError(error.message);
    if (error || data === null) throw new StudioError("The database didn’t answer. Check the connection and try again.");
    return data;
  };
  /** The database returns a thousand rows at most, so long lists are read page by page. */
  const everything = async <T>(query: (from: number, to: number) => PromiseLike<Answer<T[]>>): Promise<T[]> => {
    const all: T[] = [];
    for (;;) {
      const page = check(await query(all.length, all.length + PAGE - 1));
      all.push(...page);
      if (page.length < PAGE) return all;
    }
  };
  const ask = async <T>(action: string, id?: string): Promise<T> => {
    const res = await fetch("/api/newsletter", { method: "POST", headers: { authorization: `Bearer ${await token()}`, "content-type": "application/json" }, body: JSON.stringify({ action, id }) }).catch(() => null);
    const answer = (await res?.json().catch(() => null)) as (T & { error?: string }) | null;
    if (res?.ok && answer) return answer;
    throw new StudioError(answer?.error ?? (res?.status === 401 || res?.status === 403 ? "You’re no longer signed in. Sign in again and try once more." : "The site didn’t answer. Check the connection and try again."));
  };

  return {
    issues: () => everything<Newsletter>((a, b) => db.from("newsletters").select("*").order("created_at", { ascending: false }).range(a, b)),
    results: () => everything<NewsletterResults>((a, b) => db.from("newsletter_results").select("*").order("newsletter_id").range(a, b)),
    async save({ slug, subject, preheader, lang, format, body, on_site }, id) {
      const row = { slug, subject, preheader, lang, format, body, on_site };
      return check(await (id ? db.from("newsletters").update(row).eq("id", id) : db.from("newsletters").insert(row)).select("*").single<Newsletter>());
    },
    async showOnSite(id, on_site) { check(await db.from("newsletters").update({ on_site }).eq("id", id).select("id")); },
    async remove(id) { check(await db.from("newsletters").delete().eq("id", id).select("id")); },
    deliveries: (id) => everything<Delivery>((a, b) => db.from("deliveries").select("id,email,status,error,opened_at,opens,clicked,unsubscribed_at").eq("newsletter_id", id).order("email").range(a, b)),
    contacts: () => everything<Subscriber>((a, b) => db.from("subscribers").select("id,email,name,status,page,created_at,unsubscribed_at,tags").order("created_at", { ascending: false }).order("id").range(a, b)),
    contactResults: () => everything<ContactResults>((a, b) => db.from("contact_results").select("*").order("subscriber_id").range(a, b)),
    async addContacts(people, tags = []) {
      let added = 0;
      for (let i = 0; i < people.length; i += 500) {
        const rows = people.slice(i, i + 500).map((p) => ({ email: p.email, name: p.name, page: "import", tags, status: p.status, unsubscribed_at: p.status === "unsubscribed" ? new Date().toISOString() : null }));
        added += check(await db.from("subscribers").upsert(rows, { onConflict: "email", ignoreDuplicates: true }).select("id")).length;
      }
      return added;
    },
    async describe(id, about) { check(await db.from("subscribers").update(about).eq("id", id).select("id")); },
    async unsubscribe(id) { check(await db.from("subscribers").update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() }).eq("id", id).select("id")); },
    async removeContact(id) { check(await db.from("subscribers").delete().eq("id", id).select("id")); },
    sending: () => ask<SendingState>("state"),
    test: async (id) => (await ask<{ to: string }>("test", id)).to,
    start: async (id) => void (await ask("start", id)),
    retry: async (id) => void (await ask("retry", id)),
    next: (id) => ask("next", id),
  };
}
