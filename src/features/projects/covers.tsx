import type { ReactNode } from "react";
import { seeded } from "@/features/scene/flora";

const INK = "#101f31", CREAM = "#f3f0e9", CORAL = "#ff765e", SAGE = "#b9c4a6", DENIM = "#4c6a91", KRAFT = "#d9b88a", BLUSH = "#ffe0d8";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const word = { fontFamily: "var(--display)", textAnchor: "middle" } as const;

/** One drawing per project: a picture of its idea, not decoration. Projects not listed use their discipline's drawing. */
export const covers: Record<string, { bg: string; art: ReactNode }> = {
  fahman: { bg: SAGE, art: <>
    <text x="210" y="196" fontSize="170" fill={INK} {...word}>باب</text>
    <circle cx="276" cy="226" r="40" stroke={CORAL} strokeWidth="9" {...line} /><path d="M306 254L338 284" stroke={CORAL} strokeWidth="13" {...line} />
    <text x="78" y="110" fontSize="86" fill={CREAM} {...word}>؟</text></> },
  kwefi: { bg: BLUSH, art: <>{Array.from({ length: 40 }, (_, i) => {
    const r = seeded(i + 3); const x = 36 + (i % 8) * 46, y = 32 + Math.floor(i / 8) * 50;
    return <g key={i} transform={`rotate(${r() * 24 - 12} ${x + 15} ${y + 18})`}><path d={`M${x} ${y + 10}L${x + 15} ${y}L${x + 30} ${y + 10}V${y + 36}H${x}Z`} fill={[INK, CORAL, "#fffdf8", DENIM, KRAFT][Math.floor(r() * 5)]} stroke={INK} strokeWidth="2.5" /><circle cx={x + 15} cy={y + 10} r="3" fill={BLUSH} /></g>;
  })}</> },
  "sales-agents": { bg: INK, art: <>
    <path d="M70 150H350" stroke={CREAM} strokeWidth="5" strokeDasharray="2 13" {...line} />
    {[50, 122, 194, 266].map((x, i) => <g key={x}><circle cx={x} cy="150" r="28" fill={[DENIM, SAGE, KRAFT, CORAL][i]} /><circle cx={x - 11} cy="146" r="5" fill={INK} /><circle cx={x + 11} cy="146" r="5" fill={INK} /><path d={`M${x} 122V104`} stroke={CREAM} strokeWidth="5" /><circle cx={x} cy="99" r="7" fill={CREAM} /></g>)}
    <path d="M322 104H372L388 120V200H322Z" fill={CREAM} /><path d="M334 138H374M334 152H366" stroke={INK} strokeWidth="5" {...line} /><path d="M334 188V172H344V188M350 188V162H360V188M366 188V178H376V188" fill={CORAL} /></> },
  "mmm-toolkit": { bg: "#fffdf8", art: <>
    <path d="M50 250Q130 66 380 62V108Q170 116 50 250Z" fill={CORAL} opacity=".3" /><path d="M50 250Q150 90 380 84" stroke={CORAL} strokeWidth="8" {...line} />
    <path d="M50 250Q220 176 380 168V206Q230 212 50 250Z" fill={DENIM} opacity=".25" /><path d="M50 250Q225 194 380 187" stroke={DENIM} strokeWidth="8" {...line} />
    <path d="M50 36V250H384" stroke={INK} strokeWidth="6" {...line} /><circle cx="206" cy="132" r="13" fill={INK} /></> },
  "career-signal": { bg: DENIM, art: <>
    {[128, 94, 60].map((r, i) => <path key={r} d={`M${210 - r * 0.86} ${206 - r * 0.5}A${r} ${r} 0 0 1 ${210 + r * 0.86} ${206 - r * 0.5}`} stroke={i === 1 ? CORAL : CREAM} strokeWidth="14" {...line} />)}
    <circle cx="210" cy="180" r="19" fill={CREAM} /><path d="M174 258Q174 212 210 212T246 258Z" fill={CREAM} /></> },
  "marketing-assistant": { bg: KRAFT, art: <>
    <path d="M62 50H298V170H138L104 204V170H62Z" fill="#fffdf8" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M90 84H268M90 110H240M90 136H200" stroke={INK} strokeWidth="7" {...line} />
    <rect x="214" y="124" width="58" height="26" rx="13" fill={CORAL} /><path d="M326 134H372V252H280V180" stroke={INK} strokeWidth="6" {...line} /><path d="M300 206H352M300 226H338" stroke={INK} strokeWidth="6" {...line} /></> },
  "customer-segments": { bg: SAGE, art: <>{Array.from({ length: 60 }, (_, i) => {
    const r = seeded(i + 11), c = i % 3;
    return <circle key={i} cx={[112, 214, 318][c]! + (r() + r() - 1) * 66} cy={[196, 98, 190][c]! + (r() + r() - 1) * 58} r={5 + r() * 7} fill={[INK, CORAL, DENIM][c]} />;
  })}<circle cx="112" cy="196" r="72" stroke={INK} strokeWidth="4" strokeDasharray="1 11" {...line} /><circle cx="214" cy="98" r="72" stroke={INK} strokeWidth="4" strokeDasharray="1 11" {...line} /><circle cx="318" cy="190" r="72" stroke={INK} strokeWidth="4" strokeDasharray="1 11" {...line} /></> },
  ghumrah: { bg: "#6b4532", art: <>
    <text x="150" y="132" fontSize="92" fill={CREAM} {...word}>غَمرة</text><path d="M226 154H352Q350 254 289 254T226 154Z" fill={CREAM} /><path d="M350 172Q390 170 378 202T334 226" stroke={CREAM} strokeWidth="11" {...line} /><path d="M206 268H372" stroke={CORAL} strokeWidth="9" {...line} /><path d="M268 134q-12-18 0-34t0-34M302 134q-12-18 0-34t0-34" stroke={KRAFT} strokeWidth="6" {...line} /></> },
  "youtube-audit": { bg: CREAM, art: <>
    <rect x="78" y="44" width="92" height="206" fill={CORAL} stroke={INK} strokeWidth="5" /><rect x="212" y="222" width="92" height="28" fill={DENIM} stroke={INK} strokeWidth="5" /><path d="M50 250H372" stroke={INK} strokeWidth="6" {...line} /><path d="M112 72L142 90L112 108Z" fill={INK} /><text x="282" y="150" fontSize="78" fill={INK} {...word}>7.3×</text></> },
  "not-ready-yet": { bg: "#ffd7c9", art: <>
    <path d="M196 214H224V300H196Z" fill={INK} /><rect x="44" y="60" width="332" height="156" fill="#fffdf8" stroke={INK} strokeWidth="7" /><path d="M210 60H376V216H210Z" fill="#0b0b0b" /><text x="293" y="132" fontSize="46" fill="#fff" {...word}>لسة مش</text><text x="293" y="180" fontSize="46" fill="#fff" {...word}>جاهز؟</text><path d="M84 122H170M84 146H146" stroke={INK} strokeWidth="9" {...line} /></> },
  "gulf-arabic": { bg: CORAL, art: <>
    <path d="M44 56H376V206H246L206 250V206H44Z" fill="#fffdf8" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><text x="210" y="162" fontSize="84" fill={INK} {...word}>وش عندك؟</text></> },
  "seo-writing": { bg: DENIM, art: <>
    <rect x="48" y="42" width="324" height="48" rx="24" fill="#fffdf8" stroke={INK} strokeWidth="5" /><circle cx="342" cy="64" r="10" stroke={INK} strokeWidth="5" fill="none" /><path d="M349 72L358 80" stroke={INK} strokeWidth="6" {...line} />
    <path d="M56 124H264" stroke={CORAL} strokeWidth="13" {...line} /><path d="M56 148H336" stroke={CREAM} strokeWidth="6" {...line} />{[190, 238].map((y) => <g key={y} opacity=".55"><path d={`M56 ${y}H214`} stroke={CREAM} strokeWidth="10" {...line} /><path d={`M56 ${y + 20}H310`} stroke={CREAM} strokeWidth="5" {...line} /></g>)}</> },
  sugarfreetalks: { bg: "#7d2f3a", art: <>
    <g stroke={KRAFT} strokeWidth="6" {...line}>{Array.from({ length: 5 }, (_, j) => Array.from({ length: 7 }, (_, i) => <path key={`${i}-${j}`} d={`M${46 + i * 48} ${36 + j * 50}l22 22M${68 + i * 48} ${36 + j * 50}l-22 22`} stroke={(i + j) % 3 ? KRAFT : CORAL} />))}</g><path d="M30 286L390 14" stroke={CREAM} strokeWidth="6" {...line} /><path d="M376 12q18-8 16 10q-10 10-20 4" stroke={CREAM} strokeWidth="5" {...line} /></> },
  apexstallion: { bg: "#0c1826", art: <>
    <path d="M44 44H210V256H44Z" fill={KRAFT} /><path d="M210 44H376V256H210Z" fill={DENIM} /><circle cx="210" cy="132" r="46" fill={CREAM} /><path d="M126 256Q130 186 210 186T294 256Z" fill={CREAM} /><path d="M210 86A46 46 0 0 1 210 178V186Q290 186 294 256H210Z" fill={CORAL} /><path d="M20 26H400M20 274H400" stroke={CREAM} strokeWidth="12" strokeDasharray="16 16" /></> },
  ciscowise: { bg: SAGE, art: <>
    <path d="M210 40L322 76V150Q318 228 210 264Q102 228 98 150V76Z" fill={INK} /><path d="M134 122H200M134 150H176M134 178H190" stroke={SAGE} strokeWidth="8" {...line} /><path d="M206 158L232 186L286 116" stroke={CORAL} strokeWidth="15" {...line} /></> },
  "automation-toolkit": { bg: KRAFT, art: <>
    <path d="M52 78H150L172 104H368V256H52Z" fill={DENIM} stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M52 126H368" stroke={INK} strokeWidth="5" />{[[90, 40, CORAL], [170, 22, "#fffdf8"], [250, 44, SAGE], [318, 30, CREAM]].map(([x, y, f]) => <rect key={x} x={x as number} y={y as number} width="42" height="52" fill={f as string} stroke={INK} strokeWidth="5" transform={`rotate(${((x as number) % 17) - 8} ${x} ${y})`} />)}<path d="M100 172L128 192L100 212M146 214H196" stroke={CREAM} strokeWidth="9" {...line} /></> },
  realitysimsuit: { bg: DENIM, art: <>
    <circle cx="210" cy="56" r="26" fill={CREAM} /><path d="M210 92V176M210 108L154 150L166 196M210 108L266 150L254 196M210 176L180 224L184 274M210 176L240 224L236 274" stroke={CREAM} strokeWidth="19" {...line} /><path d="M154 108L138 150L150 204M266 108L282 150L270 204M176 176L162 226L166 276M244 176L258 226L254 276M160 108H260M172 176H248" stroke={INK} strokeWidth="7" {...line} />{[[138, 150], [282, 150], [162, 226], [258, 226], [210, 176]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill={CORAL} stroke={INK} strokeWidth="5" />)}</> },
  "simple-shell": { bg: INK, art: <>
    <path d="M70 84L142 150L70 216" stroke={CORAL} strokeWidth="24" {...line} /><path d="M176 222H300" stroke={CREAM} strokeWidth="24" {...line} /></> },
};
