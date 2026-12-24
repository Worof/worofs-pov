import { site } from "@/content/site";
import { profileRepository } from "@/repositories";
import { mailer } from "./mailer";
import { rest } from "./supabase";
import { runDue, runnerKey, type Stage, type World } from "./run-automations";

const stageWith = (key: string): Stage => ({
  clocks: () => rest("rpc/automation_clocks", { body: { key } }),
  fire: (automation, moment, today) => rest("rpc/automation_fire", { body: { key, automation, moment, today } }),
  claim: (how_many) => rest("rpc/automation_claim", { body: { key, how_many } }),
  email: (run, at_step, targets) => rest("rpc/automation_email", { body: { key, run, at_step, targets } }),
  emailed: (delivery, result, problem) => rest("rpc/automation_emailed", { body: { key, delivery, result, problem } }),
  move: (run, from_step, change) => rest("rpc/automation_move", { body: { key, run, from_step, change } }),
});

/** Tells another service. It gets one try with a short wait, and never holds a person up. */
async function post(url: string, body: unknown): Promise<string> {
  const res = await fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(8000), headers: { "content-type": "application/json", "user-agent": "WorofsPOV-Automation" }, body: JSON.stringify(body) }).catch(() => null);
  return res?.ok ? "sent" : "failed";
}

export const secret = () => process.env.BREVO_API_KEY?.trim() ?? "";

export async function theWorld(): Promise<World | null> {
  const { name, email } = await profileRepository.settings();
  const mail = mailer({ name: `${name} | ${site.name}`, email });
  return mail && { stage: stageWith(runnerKey(secret())), mail, owner: { name, email }, now: () => new Date(), chance: Math.random, post };
}

/** Takes whatever is due. Safe to call at any time and by anyone: it only does what was already due, once. */
export async function runNow(budget?: number): Promise<void> {
  try {
    const world = await theWorld();
    if (world) await runDue(world, budget);
  } catch (e) {
    // Before automations are set up the database says so. There is nothing to do then.
    if (!/Not the runner|automation_/.test(String(e))) console.error("Automations:", e);
  }
}
