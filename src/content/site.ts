export const site = {
  name: "Worof’s POV",
  owner: "Worof Ahmed",
  tagline: "Marketing, AI, engineering, and everything in between.",
  description:
    "The portfolio of Worof Ahmed: an Egyptian computer engineer who writes, leads creative teams, and builds AI and data systems.",
  /** Set NEXT_PUBLIC_SITE_URL in the host's settings once the domain is chosen. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://worofspov.vercel.app",
} as const;

export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/creative", label: "Creative" },
  { href: "/life", label: "Life" },
  { href: "/tools", label: "Tools" },
  { href: "/pov", label: "Blog" },
] as const;
