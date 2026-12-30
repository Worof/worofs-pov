import Image from "next/image";
import type { Project } from "@/domain/project";
import { crown, seeded } from "@/features/scene/flora";
import styles from "./Cover.module.css";

type Kind = "ai" | "engineering" | "data" | "creative" | "strategy";
const PALETTE: Record<Kind, readonly [string, string, string]> = {
  ai: ["#101f31", "#ff765e", "#f3f0e9"],
  engineering: ["#4c6a91", "#f3f0e9", "#ff765e"],
  data: ["#b9c4a6", "#101f31", "#ff765e"],
  creative: ["#ffe0d8", "#ff765e", "#101f31"],
  strategy: ["#d9b88a", "#101f31", "#fffdf8"],
};

/** What each discipline looks like when there is no screenshot. Categories added later borrow the creative one. */
const DRAW: Record<Kind, (seed: number, a: string, b: string) => React.ReactNode> = {
  ai: (seed, a, b) => {
    const rnd = seeded(seed);
    const n = Array.from({ length: 9 }, (_, i) => [50 + (i % 3) * 145 + rnd() * 40, 46 + Math.floor(i / 3) * 92 + rnd() * 34] as const);
    return (<>
      <path d={n.flatMap(([x, y], i) => n.slice(i + 1).filter(([u, v]) => Math.hypot(u - x, v - y) < 185).map(([u, v]) => `M${x} ${y}L${u} ${v}`)).join("")} stroke={b} strokeWidth="2.5" opacity=".6" />
      {n.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 4 === 1 ? 22 : 11} fill={i % 4 === 1 ? a : b} />)}
    </>);
  },
  engineering: (seed, a, b) => {
    const rnd = seeded(seed);
    return Array.from({ length: 7 }, (_, i) => {
      const x = 30 + rnd() * 90;
      return <g key={i}><path d={`M${x} ${42 + i * 36}h${90 + rnd() * 160}`} stroke={i % 3 === 1 ? b : a} strokeWidth="13" strokeLinecap="round" /><path d={`M${x - 24} ${42 + i * 36}h1`} stroke={a} strokeWidth="13" strokeLinecap="round" opacity=".5" /></g>;
    });
  },
  data: (seed, a, b) => {
    const rnd = seeded(seed);
    return Array.from({ length: 54 }, (_, i) => {
      const c = i % 3;
      return <circle key={i} cx={[110, 215, 320][c]! + (rnd() + rnd() - 1) * 74} cy={[196, 100, 190][c]! + (rnd() + rnd() - 1) * 66} r={5 + rnd() * 7} fill={c === 1 ? b : a} opacity={c === 2 ? 0.45 : 0.95} />;
    });
  },
  creative: (seed, a, b) => (<>
    <path d={crown(150, 150, 104, 92, 7, seed)} fill={a} />
    <path d="M70 232C130 40 180 300 236 132S330 90 366 214" stroke={b} strokeWidth="9" strokeLinecap="round" />
    <circle cx="308" cy="78" r="26" stroke={b} strokeWidth="9" />
  </>),
  strategy: (_seed, a, b) => (<>
    {[118, 84, 50].map((r, i) => <circle key={r} cx="210" cy="152" r={r} stroke={a} strokeWidth="8" opacity={0.35 + i * 0.3} />)}
    <circle cx="210" cy="152" r="18" fill={b} stroke={a} strokeWidth="8" />
    <path d="M54 262L176 172M176 172l-32 4M176 172l-10 30" stroke={a} strokeWidth="8" strokeLinecap="round" />
  </>),
};

const seedOf = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Newer categories, and which drawing suits them. */
const LIKE: Record<string, Kind> = { ml: "ai", systems: "engineering", hardware: "engineering", "case-studies": "strategy" };
const isKind = (s: string | undefined): s is Kind => !!s && s in PALETTE;
const ratio = (s: { width: number; height: number }) => s.width / s.height;

/** The real thing first: images, then the brand's logo, and a drawing only when there is neither. */
export function Cover({ project, sizes = "(max-width: 700px) 92vw, 45vw", priority }: { project: Project; sizes?: string; priority?: boolean }) {
  const kind = project.disciplines.map((d) => LIKE[d] ?? d).find(isKind) ?? "creative";
  const [bg, a, b] = PALETTE[kind];
  const [first] = project.shots;
  if (first && ratio(first) < 0.7 && project.shots.slice(0, 3).every((s) => ratio(s) < 0.7)) {
    return (
      <div className={styles.cover} style={{ background: bg }} data-tall>
        {project.shots.slice(0, 3).map((s) => <Image key={s.src} src={s.src} alt="" width={s.width} height={s.height} sizes="220px" priority={priority} />)}
      </div>
    );
  }
  // Square and upright pieces are shown whole, side by side.
  const upright = project.shots.slice(0, 3).filter((s) => ratio(s) < 1.2);
  if (first && ratio(first) < 1.2 && upright.length > 1) {
    return (
      <div className={styles.cover} style={{ background: bg }} data-row>
        {upright.map((s) => <Image key={s.src} src={s.src} alt="" width={s.width} height={s.height} sizes="300px" style={{ flex: `${ratio(s)} 1 0` }} priority={priority} />)}
      </div>
    );
  }
  if (first) return <div className={styles.cover} style={{ background: bg }}><Image src={first.src} alt="" width={first.width} height={first.height} sizes={sizes} priority={priority} /></div>;
  const logo = project.brands.find((x) => x.logo)?.logo;
  if (logo) return <div className={styles.cover} style={{ background: "#fffdf8" }} data-logo><Image src={logo.src} alt="" width={logo.width} height={logo.height} sizes="300px" /></div>;
  return (
    <div className={styles.cover} style={{ background: bg }}>
      <svg viewBox="0 0 420 300" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">{DRAW[kind](seedOf(project.slug), a, b)}</svg>
    </div>
  );
}
