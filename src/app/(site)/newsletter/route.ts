import { redirect } from "next/navigation";
import { profileRepository } from "@/repositories";

/** Old links to the newsletter page lead to the sign-up form. */
export async function GET() {
  redirect((await profileRepository.settings()).newsletterLink || "/pov");
}
