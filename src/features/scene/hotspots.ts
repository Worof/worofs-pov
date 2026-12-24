import type { Area } from "./painting";

/**
 * The registry of things you can point at. The scene shows whatever is listed here:
 * a new object is a new entry with its place on the painting, not a change to the scene.
 */
export type HotspotId = "papers" | "laptop" | "me" | "camera" | "coffee" | "pens";

export interface PeekItem {
  title: string;
  note?: string;
  href: string;
  image?: string;
  lang?: "ar";
}

export interface Hotspot {
  id: HotspotId;
  href: string;
  /** Read out by screen readers and shown under the viewfinder. */
  label: string;
  peekTitle: string;
  peek: readonly PeekItem[];
  /** Where it is on the painting. */
  area: Area;
}

/** The order in which the viewfinder looks around before anyone has touched it. */
export const TOUR: readonly HotspotId[] = ["laptop", "camera", "coffee", "papers", "pens"];

export const hotspots: readonly Hotspot[] = [
  {
    id: "papers", area: { x: 450, y: 808, w: 340, h: 122 }, href: "/tools", label: "Sketchbook: my tools",
    peekTitle: "What I work with",
    peek: [
      { title: "Teaching machines", note: "RAG, agents, PyTorch", href: "/tools#ai" },
      { title: "Asking data questions", note: "Python, clustering, Bayesian models", href: "/tools#data" },
      { title: "Finding the words", note: "Arabic, English, Gulf dialects", href: "/tools#write" },
    ],
  },
  {
    id: "laptop", area: { x: 138, y: 640, w: 384, h: 200 }, href: "/work", label: "Laptop: my projects",
    peekTitle: "Open on my laptop",
    peek: [
      { title: "Engineering", note: "Apps, tools and a wearable exoskeleton", href: "/work?show=engineering" },
      { title: "AI", note: "Hadota, Fahman, and agents that write reports", href: "/work?show=ai" },
      { title: "Data science", note: "Customers, budgets and honest findings", href: "/work?show=data" },
      { title: "Strategy", note: "Brands, launches and audits", href: "/work?show=strategy" },
    ],
  },
  {
    id: "me", area: { x: 330, y: 178, w: 204, h: 190 }, href: "/about", label: "Me: my story",
    peekTitle: "Hi, I’m Worof",
    peek: [{ title: "From circuits to copy", note: "How an engineer ended up leading a content team", href: "/about" }],
  },
  {
    id: "camera", area: { x: 486, y: 712, w: 138, h: 100 }, href: "/creative", label: "Camera: creative work",
    peekTitle: "Through my lens",
    peek: [
      { title: "Iron bridge", href: "/creative#photos", image: "/photos/iron-bridge.jpg" },
      { title: "Red evening", href: "/creative#photos", image: "/photos/red-evening.jpg" },
      { title: "Copy, scripts and campaigns", href: "/creative#campaigns" },
    ],
  },
  {
    id: "coffee", area: { x: 546, y: 338, w: 78, h: 112 }, href: "/life", label: "Coffee: life and hobbies",
    peekTitle: "Off the clock",
    peek: [
      { title: "Coffee, obviously", note: "It got out of hand. There’s an app now", href: "/life#coffee" },
      { title: "Living by the river", href: "/life#river" },
      { title: "Egyptian brands and jewellery", href: "/life#culture" },
    ],
  },
  {
    id: "pens", area: { x: 40, y: 600, w: 100, h: 162 }, href: "/pov", label: "Pens: my newsletter",
    peekTitle: "Worof’s POV, the newsletter",
    peek: [
      { title: "دراسة سوق المنتج أهم من تصنيعه!", note: "Issue 03", href: "/pov/market-before-product", lang: "ar" },
      { title: "الـ AI مش بيصلّح الـ workflow البايظ", note: "Issue 02", href: "/pov/ai-wont-fix-your-workflow", lang: "ar" },
    ],
  },
];
