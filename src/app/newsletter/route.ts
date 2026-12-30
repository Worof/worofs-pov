import { redirect } from "next/navigation";
import { content } from "@/repositories";

/** Old links to the newsletter page lead to the sign-up form. */
export async function GET() {
  redirect((await content("en").profile.settings()).newsletterLink || "/pov");
}
