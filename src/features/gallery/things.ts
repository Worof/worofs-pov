import type { Drawing, Thing } from "@/domain/exhibit";
import { box, dice, sheet, type Mood, type Pen } from "./pixels";

/** The things that stand at the stops, and the small islands on the river. Frame 0 is at rest, 1 to 4 are what happens when someone touches them. */
export const FRAMES = 5;
export const THING = { w: 60, h: 60 };

const INK = "#101f31", CORAL = "#ff765e", PAPER = "#fffdf8", GOLD = "#ffc94d", TEAL = "#46b5b0", GREEN = "#7fa35c", BLUE = "#4c78b0", WOOD = "#8a5a36", SAND = "#e0b57c", STEEL = "#9aa4ae", PINK = "#f7a8b8";
type Draw = (c: Pen, frame: number) => void;
/** In the evening things go darker, and whatever has a light of its own is drawn after that. */
interface Look { body: Draw; light?: Draw }

/** An outlined block, the way every icon on the site is drawn. */
const block = (c: Pen, color: string, x: number, y: number, w: number, h: number) => { box(c, INK, x, y + 1, w, h - 2); box(c, INK, x + 1, y, w - 2, h); box(c, color, x + 1, y + 1, w - 2, h - 2); };
const art = (c: Pen, rows: string, x: number, y: number, inks: Record<string, string>, size = 1) => rows.split("/").forEach((row, j) => [...row].forEach((ch, i) => { if (inks[ch]) box(c, inks[ch], x + i * size, y + j * size, Math.ceil(size), Math.ceil(size)); }));
const legs = (c: Pen, y: number) => { for (let i = 0; i < 59 - y; i++) { box(c, INK, 29 - i * 0.42, y + i, 2, 1); box(c, INK, 30 + i * 0.42, y + i, 2, 1); } box(c, INK, 29, y, 2, 56 - y); };
const table = (c: Pen, y: number) => { block(c, WOOD, 6, y, 48, 5); box(c, INK, 9, y + 5, 3, 55 - y); box(c, INK, 48, y + 5, 3, 55 - y); };
const sparks = (c: Pen, f: number, color = GOLD) => { const at = [[8, 10], [48, 6], [52, 22], [5, 26], [28, 2]]; at.forEach(([x, y], i) => { if ((i + f) % 2) { box(c, color, x! + 1, y!, 1, 3); box(c, color, x!, y! + 1, 3, 1); } }); };

const robot = (c: Pen, x: number, y: number, color: string, up: boolean) => {
  box(c, INK, x + 6, y - 3, 1, 3); box(c, CORAL, x + 5, y - 5, 3, 2);
  block(c, color, x, y, 13, 10); box(c, INK, x + 3, y + 3, 2, 3); box(c, INK, x + 8, y + 3, 2, 3); box(c, INK, x + 4, y + 7, 5, 1);
  block(c, color, x + 1, y + 10, 11, 11); box(c, INK, x + 2, y + 21, 3, 5); box(c, INK, x + 8, y + 21, 3, 5);
  box(c, INK, x - 1, up ? y + 7 : y + 12, 2, 6); box(c, INK, x + 12, up ? y + 7 : y + 12, 2, 6);
};
const FROG = "..##..##../.#gg##gg#./#gwgggwgg#/#g#ggg#gg#/#gggggggg#/#g######g#/.#gggggg#./..######..", BLOOM = "...pp...../..pppp..../pppyypppp./pppyypppp./..pppp..../...pp...../...ss.../.s.ss.s../..ssss.../...ss....", CAR = "........../..######../.#www#ww#./#oooooooo#/#oooooooo#/##o####o##/.##....##./.", AIN = "........../...####.../..#...#.../..#......./..####..../.#......../.#......../..#....#../...####...";
const guesses = [FROG, BLOOM, CAR, AIN];

export const THINGS: Record<Thing, Look> = {
  boat: { body: (c, f) => {
    box(c, INK, 28, 6, 4, 54); block(c, PAPER, 8, 8, 44, 20); art(c, ".....#/....w#/...ww#w/..www#ww/.wwww#www/.....#/############/.#bbbbbbbb#/..########", 13, 10, { "#": INK, w: "#ead9bd", b: CORAL }, 1.6);
    for (let i = 0; i < 6; i++) box(c, INK, 38 + (i < 3 ? i : 5 - i) + (f % 2) * 2, 14 + i, 3, 1);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 8 && d > 3.4) box(c, d > 7 || d < 4.4 ? INK : (x + y + f * 4) % 12 < 6 ? CORAL : PAPER, 22 + x, 34 + y, 1, 1); }
  } },
  easel: { body: (c) => { for (let i = 0; i < 58; i++) { box(c, INK, 27 - i * 0.36, 1 + i, 3, 1); box(c, INK, 31 + i * 0.36, 1 + i, 3, 1); } box(c, INK, 29, 0, 3, 50); block(c, PAPER, 14, 4, 32, 41); block(c, WOOD, 9, 45, 42, 5); block(c, CORAL, 14, 42, 4, 4); block(c, TEAL, 20, 42, 4, 4); block(c, GOLD, 26, 42, 4, 4); } },
  arcade: {
    body: (c) => { block(c, CORAL, 14, 2, 32, 57); block(c, INK, 17, 13, 26, 20); block(c, GOLD, 14, 2, 32, 9); art(c, "###.#...##..#.#/#.#.#..#..#.#.#/###.#..####..#./#...##.#..#..#.", 22, 5, { "#": INK }); block(c, PAPER, 11, 35, 38, 8); box(c, INK, 18, 32, 2, 5); box(c, BLUE, 17, 30, 4, 4); box(c, GREEN, 32, 37, 4, 3); box(c, CORAL, 39, 37, 4, 3); block(c, INK, 26, 47, 8, 6); box(c, GOLD, 29, 49, 2, 2); },
    light: (c, f) => { box(c, "#16324a", 18, 14, 24, 18); if (!f) { for (let i = 0; i < 6; i++) box(c, TEAL, 21 + i * 3, 22, 2, 2); return; } const roll = dice(f * 31 + 7); for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) if (roll() < 0.6) box(c, [GOLD, PINK, TEAL][y]!, 20 + x * 3 + (f % 2), 15 + y * 3, 2, 2); box(c, PAPER, 21 + f * 4, 29, 4, 2); box(c, CORAL, 22 + f * 4, 27 - ((f * 3) % 6), 1, 2); },
  },
  robots: { body: (c, f) => {
    robot(c, 2, 34, STEEL, f === 1 || f === 4); robot(c, 23, 34, GOLD, f === 1 || f === 2 || f === 4); robot(c, 44, 34, TEAL, f === 2 || f === 3);
    const at = [[6, 25], [18, 20], [38, 20], [49, 23], [27, 14]][f]!; block(c, PAPER, at[0]!, at[1]!, 8, 9); box(c, CORAL, at[0]! + 2, at[1]! + 3, 4, 1); box(c, STEEL, at[0]! + 2, at[1]! + 5, 4, 1);
  } },
  guesser: {
    body: (c, f) => { box(c, INK, 29, 1, 2, 8); box(c, f % 2 ? GOLD : CORAL, 27, 0, 6, 4); block(c, TEAL, 9, 8, 42, 40); block(c, INK, 14, 13, 32, 24); box(c, PAPER, 14, 41, 5, 3); box(c, GOLD, 22, 41, 5, 3); box(c, CORAL, 30, 41, 5, 3); box(c, INK, 40, 40, 6, 5); box(c, INK, 14, 48, 5, 11); box(c, INK, 41, 48, 5, 11); },
    light: (c, f) => { box(c, "#eaf3ea", 15, 14, 30, 22); if (!f) art(c, ".####./##..##/....##/...##./..##../....../..##..", 24, 16, { "#": INK }, 2.4); else art(c, guesses[f - 1]!, 20, 15, { "#": INK, g: GREEN, w: PAPER, p: "#e0467a", y: GOLD, s: GREEN, o: CORAL }, 2); },
  },
  chart: { body: (c, f) => { legs(c, 40); block(c, WOOD, 4, 3, 52, 40); box(c, "#24483f", 7, 6, 46, 34); box(c, PAPER, 11, 9, 1, 27); box(c, PAPER, 11, 36, 38, 1); const roll = dice(f * 97 + 13), ink = [CORAL, GOLD, TEAL, PINK, PAPER]; let old = 0; for (let i = 0; i < 5; i++) { const h = 5 + roll() * 20; box(c, ink[i]!, 15 + i * 7, 36 - h, 5, h); if (i) for (let k = 0; k < 7; k++) box(c, PAPER, 10 + i * 7 + k, 33 - old - ((h - old) * k) / 7, 1, 1); old = h; } } },
  computer: {
    body: (c) => { table(c, 40); block(c, "#e8dcc0", 13, 4, 34, 28); block(c, INK, 17, 8, 26, 19); block(c, "#e8dcc0", 18, 32, 24, 4); block(c, "#d8c9a6", 11, 36, 38, 5); for (let i = 0; i < 10; i++) box(c, INK, 14 + i * 3.3, 38, 2, 1); },
    light: (c, f) => { box(c, "#0e2a22", 18, 9, 24, 17); const lines = [[3], [3, 11], [3, 11, 7], [3, 11, 7, 15], [3, 11, 7, 15, 9]][f]!; lines.forEach((w, i) => { box(c, "#8df0b0", 20, 11 + i * 3, 1, 1); box(c, "#8df0b0", 22, 11 + i * 3, w, 1); }); box(c, "#8df0b0", 23 + lines.at(-1)!, 10 + (lines.length - 1) * 3, 2, 2); },
  },
  headset: {
    body: (c) => { block(c, STEEL, 20, 52, 20, 7); box(c, INK, 28, 30, 4, 23); block(c, WOOD, 20, 26, 20, 6); block(c, STEEL, 10, 2, 40, 5); box(c, INK, 10, 6, 3, 8); box(c, INK, 47, 6, 3, 8); block(c, INK, 7, 9, 46, 18); block(c, "#2c4460", 10, 11, 40, 13); box(c, INK, 27, 22, 6, 6); },
    light: (c, f) => { if (f) { box(c, f % 2 ? TEAL : PINK, 13, 14, 14, 7); box(c, f % 2 ? PINK : TEAL, 33, 14, 14, 7); } else { box(c, "#5e7d9c", 13, 14, 8, 2); box(c, "#5e7d9c", 33, 14, 8, 2); } },
  },
  megaphone: { body: (c, f) => { legs(c, 34); block(c, WOOD, 26, 30, 8, 6); for (let i = 0; i < 22; i++) { const h = 7 + i * 0.95; box(c, INK, 16 + i, 20 - h / 2 - 1, 1, h + 2); box(c, i > 18 ? PAPER : CORAL, 16 + i, 20 - h / 2, 1, h); } block(c, INK, 9, 15, 8, 10); block(c, PAPER, 18, 26, 5, 8); if (f) for (let k = 0; k <= (f - 1) % 3; k++) for (let y = -6 - k * 3; y <= 6 + k * 3; y++) box(c, GOLD, 42 + k * 5 - Math.abs(y) * 0.35, 20 + y, 2, 1); } },
  telescope: { body: (c, f) => { legs(c, 28); const up = f ? 1 : 0; for (let i = 0; i < 44; i++) { const y = 26 - i * (0.3 + up * 0.14), h = i > 32 ? 12 : i > 14 ? 9 : 6; box(c, INK, 7 + i, y - h / 2 - 1, 1, h + 2); box(c, i > 32 ? GOLD : i > 14 ? BLUE : STEEL, 7 + i, y - h / 2, 1, h); } if (f) sparks(c, f); } },
  flip: { body: (c, f) => {
    box(c, INK, 14, 36, 3, 24); box(c, INK, 43, 36, 3, 24); block(c, PAPER, 3, 5, 54, 32);
    const w = [1, 0.5, 0.12, 0.5, 1][f]!, turned = f > 1; box(c, STEEL, 5, 7, 50, 28);
    const left = 30 - 25 * w; box(c, turned ? INK : PAPER, left, 7, 25 * w, 28); box(c, turned ? PAPER : INK, 30, 7, 25 * w, 28);
    if (w > 0.4) { art(c, ".###./#...#/...#./..#../...../..#..", left + 9 * w, 13, { "#": turned ? PAPER : INK }, 2.4 * w); art(c, "..#../..#../..#../..#../...../..#..", 30 + 6 * w, 13, { "#": turned ? CORAL : GOLD }, 2.4 * w); }
  } },
  coffee: { body: (c, f) => {
    for (let i = 0; i < 6; i++) for (let y = 0; y < 9; y++) box(c, i % 2 ? PAPER : CORAL, 30 + (i - 3) * (3 + y * 0.95), 2 + y, 3.6 + y * 0.95, 1); box(c, INK, 5, 11, 51, 2); box(c, INK, 29, 13, 2, 18);
    block(c, SAND, 6, 31, 48, 19); block(c, PAPER, 9, 35, 24, 11); box(c, INK, 13, 38, 14, 1); box(c, INK, 13, 41, 10, 1); box(c, INK, 13, 43, 12, 1);
    for (const x of [12, 38]) { block(c, STEEL, x, 48, 11, 11); box(c, INK, x + 4, 52, 3, 3); }
    art(c, "..##..../.#gg#.../.#gggg##/..#gg#.#/.#gggg##/.#gggg#./..####..", 37, 21, { "#": INK, g: GOLD }, 1.4); block(c, PAPER, 16, 24, 9, 8); box(c, WOOD, 17, 25, 7, f ? 3 : 1); box(c, INK, 25, 26, 2, 3);
    if (f) for (let k = 0; k < 3; k++) box(c, PAPER, 18 + ((k + f) % 2) * 3, 20 - k * 3 - (f % 2), 1, 3); if (f && f < 3) box(c, WOOD, 26, 20, 11, 1);
  } },
  typewriter: { body: (c, f) => { table(c, 42); block(c, PAPER, 17, 19 - f * 4, 26, 16 + f * 4); for (let i = 0; i < f * 2 + 1; i++) box(c, i % 3 ? STEEL : INK, 20, 21 - f * 4 + i * 3, i === f * 2 ? 9 : 18 - (i % 3) * 3, 1); block(c, INK, 11, 26, 38, 5); block(c, TEAL, 13, 30, 34, 12); for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) box(c, f && (x + y + f) % 4 === 0 ? GOLD : PAPER, 17 + x * 3.4, 34 + y * 4, 2, 2); box(c, INK, 8 + f * 2, 27, 4, 3); } },
  camera: { body: (c, f) => { legs(c, 34); block(c, STEEL, 24, 8, 14, 7); block(c, WOOD, 11, 13, 38, 22); block(c, INK, 20, 15, 18, 18); for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (Math.hypot(x - 5.5, y - 5.5) < 6) box(c, Math.hypot(x - 5.5, y - 5.5) < 3 ? BLUE : STEEL, 23 + x, 18 + y, 1, 1); box(c, CORAL, 14, 10, 6, 3); box(c, PAPER, 26, 20, 2, 2); if (f % 2) { box(c, PAPER, 40, 4, 12, 12); box(c, GOLD, 44, 0, 4, 20); box(c, GOLD, 36, 8, 20, 4); } } },
  news: { body: (c, f) => {
    block(c, CORAL, 3, 1, 54, 9); art(c, "#..#.###.#...#.###/##.#.#...#...#.#../#.##.##..#.#.#.###/#..#.#...#.#.#...#/#..#.###..#.#..###", 21, 3, { "#": PAPER }); block(c, TEAL, 5, 9, 50, 50); box(c, "#1d3a3a", 9, 13, 42, 20);
    for (let i = 0; i < 4; i++) { const y = 15 + (f && (i + f) % 2 ? -2 : 0); block(c, PAPER, 9 + i * 10.5, y, 10, 14); box(c, INK, 11 + i * 10.5, y + 3, 6, 1); box(c, [CORAL, GOLD, BLUE, PINK][i]!, 11 + i * 10.5, y + 5, 6, 4); box(c, STEEL, 11 + i * 10.5, y + 11, 6, 1); }
    block(c, SAND, 4, 33, 52, 5); block(c, PAPER, 10, 42, 18, 12); block(c, PAPER, 32, 42, 18, 12); box(c, INK, 13, 45, 12, 1); box(c, INK, 35, 45, 12, 1); box(c, STEEL, 13, 48, 12, 1); box(c, STEEL, 35, 48, 12, 1);
  } },
  toolbox: { body: (c, f) => {
    table(c, 46); if (f) { const y = [0, 6, 0, 4, 9][f]!; block(c, STEEL, 14, y + 4, 4, 18); block(c, CORAL, 12, y + 18, 8, 9); block(c, GOLD, 26, 14 - y, 5, 16); box(c, INK, 28, 11 - y, 1, 3); block(c, BLUE, 38, y + 2, 9, 9); box(c, INK, 41, y + 11, 3, 14); block(c, WOOD, 8, 24, 44, 5); }
    else { block(c, CORAL, 8, 24, 44, 8); box(c, INK, 22, 18, 16, 2); box(c, INK, 21, 19, 2, 6); box(c, INK, 37, 19, 2, 6); }
    block(c, CORAL, 7, 30, 46, 17); block(c, GOLD, 26, 31, 8, 7); box(c, "#c74a36", 9, 42, 42, 2);
  } },
  phone: {
    body: (c) => { block(c, CORAL, 9, 2, 42, 57); block(c, "#2c4460", 13, 12, 34, 40); box(c, INK, 13, 5, 34, 5); },
    light: (c, f) => { art(c, "###..##..#..#../#...#..#.#..#../#...####.#..#../###.#..#.##.##.", 23, 6, { "#": GOLD }); const dx = f ? (f % 2 ? 1 : -1) : 0; block(c, PAPER, 21 + dx, 20, 18, 22); block(c, INK, 18 + dx, 16 - (f ? 2 : 0), 24, 6); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) box(c, INK, 25 + dx + x * 4, 27 + y * 4, 2, 2); if (f) for (const x of [14, 44]) { box(c, GOLD, x, 15 + (f % 2) * 2, 2, 5); box(c, GOLD, x + (x < 30 ? 2 : -2), 23, 2, 2); } },
  },
};

const ground = (c: Pen) => { for (let y = 0; y < 12; y++) { const w = 34 + Math.sqrt(y) * 7; box(c, y < 3 ? GREEN : y < 5 ? "#5f7a46" : y < 8 ? "#d8bd95" : "#b58f62", 32 - w / 2, 52 + y, w, 1); } };
const palm = (c: Pen, x: number, y: number) => { box(c, WOOD, x, y, 2, 52 - y); for (const [dx, dy, w] of [[-7, 0, 7], [2, 0, 7], [-6, -2, 6], [2, -2, 6], [-9, 2, 4], [7, 2, 4], [-3, -4, 8]] as const) box(c, GREEN, x + dx, y + dy, w, 2); };
const ISLANDS: Record<Drawing, (c: Pen) => void> = {
  home: (c) => { palm(c, 9, 20); block(c, SAND, 18, 30, 26, 23); block(c, PAPER, 24, 21, 15, 10); box(c, INK, 29, 24, 4, 4); block(c, BLUE, 27, 39, 8, 14); block(c, TEAL, 20, 34, 5, 6); block(c, TEAL, 37, 34, 5, 6); for (let i = 0; i < 9; i++) box(c, i % 3 ? PAPER : SAND, 52 - i * 0.5, 26 + i * 3, 4 + i, 3); box(c, INK, 53, 30, 2, 2); box(c, INK, 53, 37, 2, 2); box(c, INK, 53, 44, 2, 2); },
  campus: (c) => { block(c, PAPER, 6, 26, 52, 27); for (let i = 0; i < 18; i++) box(c, i > 16 ? INK : CORAL, 32 - i * 1.5, 9 + i, i * 3, 1); for (let i = 0; i < 5; i++) { block(c, SAND, 9 + i * 10, 30, 6, 23); } box(c, INK, 31, 2, 1, 8); box(c, GOLD, 32, 2, 7, 4); block(c, INK, 28, 17, 8, 5); },
  solar: (c) => { for (const x of [4, 34]) { for (let y = 0; y < 18; y++) box(c, y % 6 === 0 ? PAPER : BLUE, x + 9 - y * 0.5, 28 + y, 18, 1); for (let k = 0; k < 4; k++) for (let y = 0; y < 18; y++) box(c, PAPER, x + 9 - y * 0.5 + k * 6 - (k === 3 ? 1 : 0), 28 + y, 1, 1); box(c, INK, x + 12, 46, 2, 7); } for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (Math.hypot(x - 6.5, y - 6.5) < 7) box(c, GOLD, 25 + x, 5 + y, 1, 1); for (const [x, y, w, h] of [[31, 0, 2, 3], [31, 21, 2, 3], [20, 11, 3, 2], [41, 11, 3, 2]] as const) box(c, GOLD, x, y, w, h); },
  letters: (c) => { block(c, WOOD, 6, 10, 52, 32); box(c, "#24483f", 9, 13, 46, 26); art(c, AIN, 13, 14, { "#": GOLD }, 2.3); art(c, "#...#/##.##/#.#.#/#...#/#...#", 38, 19, { "#": PAPER }, 2.4); box(c, INK, 14, 42, 3, 11); box(c, INK, 47, 42, 3, 11); },
  megaphone: (c) => { palm(c, 54, 26); c.save(); c.translate(-2, -5); THINGS.megaphone.body(c, 3); c.restore(); },
  shop: (c) => { block(c, SAND, 7, 22, 50, 31); for (let i = 0; i < 7; i++) { box(c, i % 2 ? PAPER : CORAL, 5 + i * 7.8, 18, 7.8, 10); box(c, INK, 5 + i * 7.8, 28, 7.8, 1); } block(c, BLUE, 12, 33, 20, 13); block(c, WOOD, 40, 33, 11, 20); box(c, GOLD, 48, 42, 2, 2); block(c, GOLD, 15, 38, 6, 8); block(c, CORAL, 23, 36, 6, 10); block(c, PAPER, 20, 7, 24, 9); box(c, CORAL, 24, 10, 16, 2); },
  robots: (c) => { c.save(); c.translate(2, -7); THINGS.robots.body(c, 2); c.restore(); },
  jewel: (c) => { block(c, WOOD, 14, 40, 36, 13); block(c, PAPER, 20, 30, 24, 11); box(c, GOLD, 31, 4, 2, 4); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const d = Math.abs(x - 9.5) + Math.abs(y - 9.5); if (d < 10) box(c, d > 8.4 ? INK : d < 4 ? TEAL : GOLD, 22 + x, 8 + y, 1, 1); } sparks(c, 1); },
  coffee: (c) => { c.save(); c.translate(2, -6); THINGS.coffee.body(c, 3); c.restore(); },
  light: (c) => { for (let i = 0; i < 36; i++) box(c, Math.floor(i / 7) % 2 ? CORAL : PAPER, 25 - i * 0.14, 17 + i, 14 + i * 0.28, 1); block(c, GOLD, 25, 8, 14, 10); block(c, INK, 23, 3, 18, 5); box(c, GOLD, 3, 11, 20, 3); box(c, GOLD, 41, 11, 20, 3); },
};

/** What everything outside loses of its light in the evening. */
const dusk = (c: Pen, m: Mood, w = 64, h = 64) => { if (!m.night) return; c.globalCompositeOperation = "source-atop"; box(c, "#14263f80", 0, 0, w, h); c.globalCompositeOperation = "source-over"; };

export const thing = (name: Thing, frame: number, m: Mood) => sheet(THING.w, THING.h, (c) => { const look = THINGS[name]; look.body(c, frame); dusk(c, m, THING.w, THING.h); look.light?.(c, frame); });
export const island = (name: Drawing, m: Mood) => sheet(64, 64, (c) => { ground(c); ISLANDS[name](c); dusk(c, m, 64, 64); });

/** The bow of the boat you sit in, with a rope and a cushion. */
export const bow = (m: Mood) => sheet(120, 44, (c) => {
  for (let y = 0; y < 44; y++) { const w = 16 + Math.sqrt(y) * 15.5; box(c, "#4c2f22", 60 - w / 2, y, w, 1); if (y > 3) box(c, "#6d4632", 60 - w / 2 + 3, y, w - 6, 1); if (y > 8) box(c, y % 9 === 0 ? "#4c2f22" : "#a87850", 60 - w / 2 + 8, y, w - 16, 1); }
  for (let i = 0; i < 44; i++) { const w = 16 + Math.sqrt(i) * 15.5; box(c, "#d8563f", 60 - w / 2, i, 2, 1); box(c, "#d8563f", 58 + w / 2, i, 2, 1); }
  block(c, "#c9a06a", 48, 1, 24, 5); block(c, CORAL, 34, 24, 52, 12); for (let i = 0; i < 6; i++) box(c, PAPER, 38 + i * 8, 26, 3, 8);
  dusk(c, m, 120, 44);
});
export const sail = (m: Mood) => sheet(64, 128, (c) => {
  for (let y = 0; y < 118; y++) { const w = (y / 118) ** 0.9 * 56; box(c, y % 19 === 0 ? "#ead9bd" : "#fffaf0", 4, y + 2, w, 1); } box(c, "#4c2f22", 2, 0, 3, 128); box(c, "#8a5a36", 4, 118, 58, 3); dusk(c, m, 64, 128);
});
/** Someone on the far bank, for whoever looks through the telescope. */
export const friend = (m: Mood, up: boolean) => sheet(40, 26, (c) => { block(c, WOOD, 4, 18, 32, 6); box(c, INK, 8, 24, 24, 1); block(c, BLUE, 15, 9, 9, 10); block(c, SAND, 16, 2, 7, 7); box(c, PAPER, 15, 0, 9, 3); box(c, INK, 18, 5, 1, 1); box(c, INK, 21, 5, 1, 1); if (up) { box(c, SAND, 25, 1, 2, 9); box(c, SAND, 24, 9, 2, 2); } else { box(c, SAND, 25, 9, 6, 2); box(c, SAND, 30, 5, 2, 5); } box(c, INK, 10, 6, 1, 13); box(c, CORAL, 4, 3, 7, 5); dusk(c, m, 40, 26); });
export const fish = (m: Mood) => sheet(16, 12, (c) => { art(c, "...####...#./..#oooo#.##./.#o#oooo#o#./.#oooooooo#./..#wwww##o#./...####...##", 1, 2, { "#": INK, o: CORAL, w: PAPER }); dusk(c, m, 16, 12); });
export const ring = (): HTMLCanvasElement => sheet(32, 12, (c) => { c.globalAlpha = 0.9; for (let y = 0; y < 12; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot((x - 15.5) / 16, (y - 5.5) / 6); if (d < 1 && d > 0.78) box(c, PAPER, x, y, 1, 1); } });

/** The sign over a stop. Its words are set in the font of the site, right to left where they need to be. */
export const plaque = (text: string, font: string, m: Mood) => sheet(560, 190, (c) => {
  box(c, INK, 0, 8, 560, 174); box(c, INK, 8, 0, 544, 190); box(c, PAPER, 8, 8, 544, 174); box(c, m.night ? "#2b4a63" : CORAL, 16, 16, 528, 158);
  c.fillStyle = m.night ? "#ffd58a" : INK; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = /[؀-ۿ]/.test(text) ? "rtl" : "ltr";
  for (let size = 78; size > 26; size -= 4) {
    c.font = `400 ${size}px ${font}`;
    const lines = [""]; for (const word of text.split(" ")) { const next = `${lines.at(-1)} ${word}`.trim(); if (lines.at(-1) && c.measureText(next).width > 490) lines.push(word); else lines[lines.length - 1] = next; }
    if (lines.length * size * 1.04 > 142 || lines.some((l) => c.measureText(l).width > 500)) continue;
    lines.forEach((l, i) => c.fillText(l, 280, 92 + (i - (lines.length - 1) / 2) * size * 1.02)); break;
  }
});
