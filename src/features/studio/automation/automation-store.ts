import type { SupabaseClient } from "@supabase/supabase-js";
import type { Automation, Step } from "@/domain/automation";
import { StudioError } from "../store";

export type AutomationDraft = Omit<Automation, "id" | "updated_at">;
export interface AutomationResults { automation_id: string; entered: number; active: number; finished: number; sent: number; opened: number; clicked: number }
export interface StepCount { step: string; outcome: string; n: number }
export interface Traveller { id: string; status: "active" | "done" | "stopped"; step: string | null; due_at: string; reason: string; started_at: string; ended_at: string | null; subscribers: { email: string; name: string } | null }
export interface RunnerState { ready: boolean; problem?: string; clock?: boolean }

export interface AutomationStore {
  list(): Promise<Automation[]>;
  results(): Promise<AutomationResults[]>;
  /** Issues a trigger can be about. */
  issues(): Promise<{ id: string; subject: string }[]>;
  save(draft: Partial<AutomationDraft>, id?: string): Promise<Automation>;
  remove(id: string): Promise<void>;
  counts(id: string): Promise<StepCount[]>;
  people(id: string): Promise<Traveller[]>;
  add(id: string, who: { tag?: string; email?: string }): Promise<number>;
  stop(run: string): Promise<void>;
  state(): Promise<RunnerState>;
  run(): Promise<void>;
  test(step: Step): Promise<string>;
}

export function automationStore(db: SupabaseClient, token: () => Promise<string | undefined>): AutomationStore {
  const check = <T>({ data, error }: { data: T | null; error: { code?: string; message: string } | null }): T => {
    if (error && ["PGRST205", "PGRST202", "42P01", "42703"].includes(error.code ?? "")) throw new StudioError("One step is left: the automation tables aren’t in your database yet.");
    if (error?.code === "42501" || error?.code === "PGRST301") throw new StudioError("You’re no longer signed in. Your changes are kept on this device: sign in again and save.");
    if (error && /Turn the automation on/.test(error.message)) throw new StudioError(error.message);
    if (error || data === null) throw new StudioError("The database didn’t answer. Check the connection and try again.");
    return data;
  };
  const ask = async <T>(body: object): Promise<T> => {
    const res = await fetch("/api/automation", { method: "POST", headers: { authorization: `Bearer ${await token()}`, "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const answer = (await res?.json().catch(() => null)) as (T & { error?: string }) | null;
    if (res?.ok && answer) return answer;
    throw new StudioError(answer?.error ?? "The site didn’t answer. Check the connection and try again.");
  };
  return {
    async list() { return check(await db.from("automations").select("id,name,status,trigger,steps,options,updated_at").order("created_at", { ascending: false }).returns<Automation[]>()); },
    async results() { return check(await db.from("automation_results").select("*").returns<AutomationResults[]>()); },
    async issues() { return check(await db.from("newsletters").select("id,subject").neq("status", "draft").order("sent_at", { ascending: false }).limit(100).returns<{ id: string; subject: string }[]>()); },
    async save(draft, id) { return check(await (id ? db.from("automations").update(draft).eq("id", id) : db.from("automations").insert(draft)).select("id,name,status,trigger,steps,options,updated_at").single<Automation>()); },
    async remove(id) { check(await db.from("automations").delete().eq("id", id).select("id")); },
    async counts(id) { return check(await db.from("automation_steps").select("step,outcome,n").eq("automation_id", id).returns<StepCount[]>()); },
    async people(id) { return check(await db.from("automation_runs").select("id,status,step,due_at,reason,started_at,ended_at,subscribers(email,name)").eq("automation_id", id).order("started_at", { ascending: false }).limit(300).returns<Traveller[]>()); },
    async add(id, { tag = "", email = "" }) { return check(await db.rpc("automation_add", { automation: id, with_tag: tag, address: email })) as number; },
    async stop(run) { const { error } = await db.rpc("automation_stop", { run }); if (error) check({ data: null, error }); },
    state: () => ask({ action: "state" }),
    run: async () => void (await ask({ action: "run" })),
    test: async (step) => (await ask<{ to: string }>({ action: "test", step })).to,
  };
}
