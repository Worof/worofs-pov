/** The Worof’s POV wordmark, redrawn from the brand file so it takes the page colours. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="30 62 910 124" className={className} role="img" aria-label="Worof’s POV" fill="none">
      <defs><clipPath id="lens"><circle cx="185" cy="60" r="43" /></clipPath></defs>
      <g stroke="currentColor" strokeWidth="14">
        <path d="M40 75 L60 165 L80 105 L100 165 L120 75" />
        <circle cx="185" cy="120" r="39" strokeWidth="12" />
        <path d="M256 165 V75 H292 Q316 75 316 98 Q316 121 292 121 H256 M286 121 L318 165" />
        <circle cx="380" cy="120" r="39" strokeWidth="12" />
        <path d="M505 75 H451 V165 M451 118 H496" />
        <path d="M608 92 Q608 75 580 75 Q552 75 552 97 Q552 118 580 120 Q610 122 610 143 Q610 165 580 165 Q550 165 548 148" />
      </g>
      <g fill="#ff765e">
        <circle cx="185" cy="120" r="12" /><circle cx="380" cy="120" r="12" />
        <polygon points="520,75 534,75 528,100" />
      </g>
      <g transform="translate(677 75) scale(0.75)">
        <g stroke="currentColor" strokeWidth="18">
          <path d="M9 120 V9 H52 Q86 9 86 40 Q86 71 52 71 H9" /><path d="M262 9 L301 120 L340 9" />
        </g>
        <g clipPath="url(#lens)">
          <path d="M161 82 A24 24 0 0 1 209 82 Z" fill="#ff765e" />
          <path d="M140 82 H230" stroke="currentColor" strokeWidth="4" />
          <path d="M168 94 H202" stroke="#ff765e" strokeWidth="3" />
        </g>
        <circle cx="185" cy="60" r="51" stroke="currentColor" strokeWidth="16" />
        <path d="M226.7 101.7 L254 129" stroke="#ff765e" strokeWidth="16" />
      </g>
    </svg>
  );
}

export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="140 262 744 500" className={className} aria-hidden="true">
      <circle cx="512" cy="372" r="96" fill="#ff765e" />
      <path fill="currentColor" d="M149 272H235L360 617L512 351L664 617L789 272H875L700 752H649L512 512L375 752H324Z" />
    </svg>
  );
}
