import type { ReactNode } from "react";

const KRAFT = "#d9b88a", CORAL = "#ff765e";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Drawings for projects that have no image or logo yet. They step aside as soon as one is added in the studio. */
export const covers: Record<string, { bg: string; art: ReactNode }> = {
  muzdan: { bg: "#1f3b3a", art: <>
    <path d="M96 20Q110 150 210 168Q310 150 324 20" stroke={KRAFT} strokeWidth="5" strokeDasharray="1 11" {...line} />
    <g transform="translate(210 214)" stroke={KRAFT} strokeWidth="6" {...line}><rect x="-38" y="-38" width="76" height="76" /><rect x="-38" y="-38" width="76" height="76" transform="rotate(45)" /><circle r="22" /></g>
    <circle cx="210" cy="214" r="11" fill={CORAL} /></> },
};
