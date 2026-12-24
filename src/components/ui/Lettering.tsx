import letters from "./lettering.json";

const TEXT = {
  title: "Worof’s POV",
  tag: "Marketing, AI, engineering, and everything in between.",
  logo: "Worof’s POV",
} as const;

/** Worof’s brush lettering as vectors. The ink takes the text colour; the strokes stay coral. */
export function Lettering({ piece, className }: { piece: keyof typeof TEXT; className?: string }) {
  const art: { w: number; h: number; ink: string; coral?: string } = letters[piece];
  return (
    <svg viewBox={`0 0 ${art.w} ${art.h}`} className={className} role="img" aria-label={TEXT[piece]}>
      <path fill="currentColor" d={art.ink} />
      {art.coral && <path fill="#ff765e" d={art.coral} />}
    </svg>
  );
}
