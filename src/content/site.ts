/** Facts about the site itself. Everything Worof may want to change lives in the studio. */
export const site = {
  name: "Worof’s POV",
  owner: "Worof Ahmed",
  /** Set NEXT_PUBLIC_SITE_URL in the host's settings once the domain is chosen. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://worofspov.vercel.app",
} as const;
