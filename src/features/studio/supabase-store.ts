import { createClient, type PostgrestError } from "@supabase/supabase-js";
import type { Entry } from "@/cms/fields";
import { StudioError, type Message, type Row, type StudioStore } from "./store";

const COLUMNS = "id,type,slug,position,status,data";

function check<T>({ data, error }: { data: T; error: PostgrestError | null }): NonNullable<T> {
  if (error?.code === "23505") throw new StudioError("Something else already uses this address. Change it and save again.");
  if (error?.code === "42501" || error?.code === "PGRST301") throw new StudioError("You’re no longer signed in. Your changes are kept on this device: sign in again and save.");
  if (error || !data) throw new StudioError("The database didn’t answer. Your changes are kept on this device. Check the connection and try again.");
  return data;
}

export function supabaseStore(url: string, key: string): StudioStore {
  const db = createClient(url, key);
  let recovering = false;
  db.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") recovering = true;
  });
  const token = async () => (await db.auth.getSession()).data.session?.access_token;

  return {
    async access() {
      if (!(await token())) return "signed-out";
      const { data, error } = await db.rpc("am_i_owner");
      if (error) throw new StudioError("The studio can’t reach the database. Check the connection and reload.");
      return data !== true ? "stranger" : recovering ? "new-password" : "owner";
    },
    onAccessChange(callback) {
      const { data } = db.auth.onAuthStateChange((event) => {
        // Supabase holds a lock while this runs, so the work has to wait for the next tick.
        if (event === "SIGNED_OUT" || event === "PASSWORD_RECOVERY") setTimeout(callback);
      });
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw new StudioError(error.status === 400 ? "That email and password don’t match." : "Signing in didn’t work. Wait a minute and try again.");
    },
    async signOut() {
      await db.auth.signOut({ scope: "local" });
    },
    async sendReset(email) {
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/studio` });
      if (error) throw new StudioError("The email couldn’t be sent. Wait a minute and try again.");
    },
    async setPassword(password) {
      const { error } = await db.auth.updateUser({ password });
      if (error) throw new StudioError(error.message);
      recovering = false;
    },
    async list() {
      return check(await db.from("entries").select(COLUMNS).order("position").order("slug").returns<Row[]>());
    },
    async fill(entries) {
      return check(await db.from("entries").upsert(entries as Entry[], { onConflict: "type,slug", ignoreDuplicates: true }).select(COLUMNS).returns<Row[]>());
    },
    async save({ id, ...entry }) {
      const query = id ? db.from("entries").update(entry).eq("id", id) : db.from("entries").insert(entry);
      return check(await query.select(COLUMNS).single<Row>());
    },
    async move(rows) {
      const results = await Promise.all(rows.map(({ id, position }) => db.from("entries").update({ position }).eq("id", id).select("id")));
      results.forEach((r) => check(r));
    },
    async remove(id) {
      check(await db.from("entries").delete().eq("id", id).select("id"));
    },
    async messages() {
      return check(await db.from("messages").select("id,name,email,message,about,read,created_at").order("created_at", { ascending: false }).returns<Message[]>());
    },
    async markRead(id, read) {
      check(await db.from("messages").update({ read }).eq("id", id).select("id"));
    },
    async removeMessage(id) {
      check(await db.from("messages").delete().eq("id", id).select("id"));
    },
    async testEmail() {
      const res = await fetch("/api/message/test", { method: "POST", headers: { authorization: `Bearer ${await token()}` } }).catch(() => null);
      return ((await res?.json().catch(() => null)) as { says?: string } | null)?.says ?? "The site didn’t answer. Try again in a minute.";
    },
    async upload(file, name) {
      const { error } = await db.storage.from("media").upload(name, file, { contentType: file.type, cacheControl: "31536000" });
      if (error) throw new StudioError("The file didn’t upload. Check the connection and try again.");
      return db.storage.from("media").getPublicUrl(name).data.publicUrl;
    },
    async publish() {
      const res = await fetch("/api/refresh", { method: "POST", headers: { authorization: `Bearer ${await token()}` } }).catch(() => null);
      return res?.ok ?? false;
    },
  };
}
