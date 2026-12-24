import { after } from "next/server";
import { cmsReady } from "@/cms/env";
import { runNow } from "@/server/automation-world";

export const maxDuration = 60;

/** The clock in the database knocks here every five minutes. It needs no password: a knock can only do what was already due. */
export function POST() {
  if (cmsReady) after(() => runNow());
  return new Response(null, { status: 202 });
}
