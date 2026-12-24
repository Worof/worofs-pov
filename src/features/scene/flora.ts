/** Small deterministic drawing helpers, so trees look hand-placed but render the same on server and client. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r = (n: number) => Math.round(n * 10) / 10;

/** A leafy crown: bumps around an ellipse. */
export function crown(cx: number, cy: number, rx: number, ry: number, bumps: number, seed: number) {
  const rnd = seeded(seed);
  const pts = Array.from({ length: bumps }, (_, i) => {
    const a = (i / bumps) * Math.PI * 2 - Math.PI / 2;
    const k = 0.9 + rnd() * 0.2;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as const;
  });
  const first = pts[0]!;
  let d = `M${r(first[0])} ${r(first[1])}`;
  for (let i = 1; i <= bumps; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x, y] = pts[i % bumps]!;
    const rad = Math.hypot(x - x0, y - y0) * (0.55 + rnd() * 0.12);
    d += `A${r(rad)} ${r(rad)} 0 0 1 ${r(x)} ${r(y)}`;
  }
  return d + "Z";
}

/** Short ink strokes that give the crown some volume. */
export function leafMarks(cx: number, cy: number, rx: number, ry: number, count: number, seed: number) {
  const rnd = seeded(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const k = Math.sqrt(rnd()) * 0.72;
    const s = 5 + rnd() * 6;
    d += `M${r(cx + Math.cos(a) * rx * k)} ${r(cy + Math.sin(a) * ry * k)}q${r(s * 0.6)} ${r(-s * 0.7)} ${r(s * 1.3)} 0`;
  }
  return d;
}

export interface Palm {
  trunk: string;
  fronds: string[];
  top: readonly [number, number];
}

export function palm(x: number, base: number, height: number, bend: number, seed: number): Palm {
  const rnd = seeded(seed);
  const tx = x + bend;
  const ty = base - height;
  const w = height * 0.032 + 2;
  const trunk = `M${r(x - w)} ${base}Q${r(x - w * 0.6 + bend * 0.15)} ${r(base - height * 0.55)} ${r(tx - w * 0.6)} ${r(ty)}L${r(tx + w * 0.6)} ${r(ty)}Q${r(x + w + bend * 0.2)} ${r(base - height * 0.5)} ${r(x + w)} ${base}Z`;
  const L = height * 0.46;
  const fronds = [-172, -148, -122, -96, -66, -38, -12, 10, 188].map((deg) => {
    const a = ((deg + rnd() * 10 - 5) * Math.PI) / 180;
    const len = L * (0.85 + rnd() * 0.3);
    const ex = tx + Math.cos(a) * len;
    const ey = ty + Math.sin(a) * len * 0.62 + len * 0.42;
    const mx = tx + Math.cos(a) * len * 0.55;
    const my = ty + Math.sin(a) * len * 0.75 - len * 0.12;
    const t = len * 0.1;
    return `M${r(tx)} ${r(ty)}Q${r(mx)} ${r(my - t)} ${r(ex)} ${r(ey)}Q${r(mx)} ${r(my + t * 1.5)} ${r(tx)} ${r(ty)}Z`;
  });
  return { trunk, fronds, top: [r(tx), r(ty)] };
}

/** One bay of an iron truss bridge. */
export function trussBay(x: number, y: number, w: number, h: number) {
  const n = 6;
  const s = w / n;
  let d = `M${x} ${y}V${y - h * 0.62}Q${x + w / 2} ${y - h * 1.25} ${x + w} ${y - h * 0.62}V${y}Z`;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const top = y - h * 0.62 - h * 0.63 * 2 * k * (1 - k);
    d += `M${r(x + i * s)} ${y}V${r(top)}`;
    const prevK = (i - 1) / n;
    const prevTop = y - h * 0.62 - h * 0.63 * 2 * prevK * (1 - prevK);
    d += i <= n / 2 ? `M${r(x + (i - 1) * s)} ${r(prevTop)}L${r(x + i * s)} ${y}` : `M${r(x + (i - 1) * s)} ${y}L${r(x + i * s)} ${r(top)}`;
  }
  return d;
}
