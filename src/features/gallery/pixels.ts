/** Everything around the pictures is drawn here in big pixels. The pictures themselves stay as they are. */
export interface Mood { sky: string[]; sun: string; haze: string; city: string; window: string; water: [string, string, string]; wall: [string, string, string]; floor: [string, string]; stone: [string, string]; leaf: [string, string]; flower: [string, string]; night: boolean }

export const DAY: Mood = {
  sky: ["#8fb0c4", "#a9bcc4", "#c9c6b8", "#e6cba6", "#f3c596", "#f6b588"], sun: "#fff0c9", haze: "#f0c39a", city: "#b98f86", window: "#ffd9a0",
  water: ["#7f97a3", "#93a7ab", "#e8c4a0"], wall: ["#e9d3ae", "#dfc59b", "#cbab7e"], floor: ["#d8bd95", "#cbae84"], stone: ["#f0dfc0", "#c7a87c"], leaf: ["#5f7a46", "#48613a"], flower: ["#e0467a", "#f27aa0"], night: false,
};
export const NIGHT: Mood = {
  sky: ["#0b1626", "#0f1d31", "#14263f", "#1b314e", "#26405f", "#35506d"], sun: "#f3f0e9", haze: "#223a56", city: "#152538", window: "#ffc873",
  water: ["#12263c", "#19324c", "#4a6480"], wall: ["#46536a", "#3e4a60", "#313c50"], floor: ["#364358", "#2f3b4f"], stone: ["#5d6a80", "#2c374a"], leaf: ["#2d4236", "#23352c"], flower: ["#8f3459", "#b34f74"], night: true,
};

/** The same picture every time, without a stored one. */
export function dice(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export type Pen = CanvasRenderingContext2D;
export function sheet(w: number, h: number, draw: (c: Pen) => void): HTMLCanvasElement {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  draw(el.getContext("2d")!);
  return el;
}
export const box = (c: Pen, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

export const sky = (m: Mood) => sheet(256, 128, (c) => {
  const roll = dice(7), band = 128 / m.sky.length;
  m.sky.forEach((color, i) => {
    box(c, color, 0, i * band, 256, band + 1);
    // Two rows of loose pixels where one colour meets the next.
    if (i) for (let x = 0; x < 256; x += 2) { box(c, m.sky[i - 1]!, x, i * band, 1, 1); if (x % 4 === 0) box(c, m.sky[i - 1]!, x + 1, i * band + 2, 1, 1); }
  });
  if (m.night) for (let i = 0; i < 90; i++) box(c, i % 5 ? "#8fa3b8" : "#f3f0e9", roll() * 256, roll() * 86, 1, 1);
  else for (let i = 0; i < 9; i++) { const x = roll() * 230, y = 40 + roll() * 50, w = 14 + roll() * 26; box(c, "#fbe3c4", x, y, w, 2); box(c, "#fbe3c4", x + 5, y - 2, w * 0.5, 2); }
});

/** The far bank: palms, towers and minarets, the way a city on the Nile looks from the water. */
export const city = (m: Mood) => sheet(512, 64, (c) => {
  const roll = dice(41);
  box(c, m.city, 0, 58, 512, 6);
  for (let x = 0; x < 512;) {
    const w = 8 + Math.floor(roll() * 16), h = 9 + Math.floor(roll() * 22), kind = roll();
    if (kind < 0.62) {
      box(c, m.city, x, 60 - h, w, h);
      if (roll() < 0.4) box(c, m.city, x + 2, 57 - h, 4, 3);
      for (let wy = 63 - h; wy < 56; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (roll() < (m.night ? 0.34 : 0.1)) box(c, m.window, wx, wy, 1, 2);
    } else if (kind < 0.72) {
      const mx = x + w / 2; box(c, m.city, mx - 1, 22, 3, 38); box(c, m.city, mx - 2, 34, 5, 2); box(c, m.city, mx - 2, 26, 5, 2); box(c, m.city, mx, 17, 1, 6);
      box(c, m.city, mx + 5, 46, 14, 14); box(c, m.city, mx + 7, 42, 10, 4); box(c, m.city, mx + 9, 40, 6, 2);
    } else for (let i = 0; i < 2; i++) {
      const px = x + 4 + i * 8, top = 42 + Math.floor(roll() * 6); box(c, m.city, px, top, 1, 18); box(c, m.city, px - 4, top, 9, 1); box(c, m.city, px - 3, top - 1, 7, 1); box(c, m.city, px - 5, top + 1, 2, 2); box(c, m.city, px + 4, top + 1, 2, 2); box(c, m.city, px - 2, top - 2, 2, 1); box(c, m.city, px + 1, top - 2, 2, 1);
    }
    x += w + Math.floor(roll() * 5);
  }
});

export const water = (m: Mood) => sheet(64, 64, (c) => {
  const roll = dice(19);
  box(c, m.water[0], 0, 0, 64, 64);
  for (let i = 0; i < 70; i++) box(c, i % 6 ? m.water[1] : m.water[2], roll() * 60, roll() * 64, 3 + roll() * 9, 1);
});

/** One stretch of the wall, as wide as the place of one picture. */
export const wall = (m: Mood) => sheet(96, 120, (c) => {
  const roll = dice(5);
  box(c, m.wall[0], 0, 0, 96, 120);
  for (let y = 14, row = 0; y < 106; y += 13, row++) for (let x = row % 2 ? -12 : 0; x < 96; x += 24) {
    if (roll() < 0.35) box(c, m.wall[1], x + 1, y + 1, 23, 12);
    box(c, m.wall[1], x, y, 24, 1); box(c, m.wall[1], x, y, 1, 13);
    if (roll() < 0.3) box(c, m.wall[2], x + 4 + roll() * 14, y + 4 + roll() * 5, 2, 1);
  }
  box(c, m.stone[0], 0, 0, 96, 9); box(c, m.wall[2], 0, 9, 96, 2); box(c, m.stone[1], 0, 4, 96, 1);
  box(c, m.wall[2], 0, 105, 96, 2); box(c, m.wall[1], 0, 107, 96, 13); for (let x = 0; x < 96; x += 16) box(c, m.wall[2], x, 107, 1, 13);
});

export const floor = (m: Mood) => sheet(64, 128, (c) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { box(c, m.floor[(x + y) % 2]!, x * 16, y * 16, 16, 16); box(c, m.floor[1], x * 16, y * 16, 16, 1); }
  box(c, m.stone[1], 0, 0, 64, 3); box(c, m.stone[0], 0, 3, 64, 4);
});

/** The balustrade between the walk and the water. What is empty here is seen through. */
export const rail = (m: Mood) => sheet(48, 40, (c) => {
  box(c, m.stone[0], 0, 0, 48, 6); box(c, m.stone[1], 0, 6, 48, 2); box(c, m.stone[0], 0, 34, 48, 6); box(c, m.stone[1], 0, 33, 48, 1);
  for (let x = 2; x < 48; x += 12) { box(c, m.stone[0], x + 2, 8, 4, 26); box(c, m.stone[0], x + 1, 16, 6, 11); box(c, m.stone[1], x + 6, 16, 1, 11); box(c, m.stone[1], x + 5, 8, 1, 8); }
});

export const flowers = (m: Mood, seed: number) => sheet(64, 48, (c) => {
  const roll = dice(seed);
  for (let i = 0; i < 420; i++) {
    const x = 32 + (roll() + roll() - 1) * 31, deep = (1 - Math.abs(x - 32) / 34) * 42, y = roll() * roll() * deep, kind = roll();
    box(c, kind < 0.38 ? m.leaf[0] : kind < 0.55 ? m.leaf[1] : kind < 0.85 ? m.flower[0] : m.flower[1], x, y, 3, 2);
  }
});

export const lamp = (m: Mood) => sheet(20, 72, (c) => {
  const ink = "#101f31";
  box(c, ink, 9, 18, 2, 48); box(c, ink, 7, 64, 6, 4); box(c, ink, 5, 68, 10, 4); box(c, ink, 7, 36, 6, 2);
  box(c, ink, 5, 4, 10, 14); box(c, ink, 7, 1, 6, 3); box(c, m.night ? "#ffd58a" : "#fff3d6", 7, 6, 6, 10); box(c, ink, 9, 0, 2, 2);
});

/** Light in rings of big pixels, for the lamps, the pictures and the sun. */
export const glow = (color: string, strength: number) => sheet(40, 40, (c) => {
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    const d = Math.hypot(x - 19.5, y - 19.5) / 20, a = d < 1 ? Math.round((1 - d) ** 1.5 * 8) / 8 : 0;
    if (a > 0) { c.globalAlpha = a * strength; box(c, color, x, y, 1, 1); }
  }
});
export const disc = (color: string) => sheet(24, 24, (c) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (Math.hypot(x - 11.5, y - 11.5) < 11.6) box(c, color, x, y, 1, 1); });

/** A felucca, with the tall sail that only makes sense on the Nile. */
export const felucca = (m: Mood) => sheet(56, 72, (c) => {
  const sail = m.night ? "#b9c4d2" : "#fffaf0", fold = m.night ? "#93a2b5" : "#ead9bd", wood = m.night ? "#2a3950" : "#6d4632", edge = m.night ? "#1b283a" : "#4c2f22";
  for (let y = 2; y < 58; y++) { const w = Math.round((y / 58) ** 0.85 * 34); box(c, y % 13 === 0 ? fold : sail, 22 - Math.round(y * 0.14), y, w, 1); }
  box(c, edge, 21, 6, 1, 56); box(c, wood, 6, 60, 46, 3); box(c, wood, 8, 63, 42, 3); box(c, edge, 11, 66, 36, 2); box(c, m.night ? "#ff8d78" : "#d8563f", 6, 60, 46, 1); box(c, edge, 40, 54, 3, 6); box(c, "#e9b58c", 40, 51, 3, 3);
});

const CAT = {
  sit: ["...........#..#..", "..........#o##o#.", "..........#oooo#.", ".........##o#o#o#", ".........#ooowwo#", "........##oowwww#", ".......#oooowww#.", "......#oooooww#..", ".##...#oooooww#..", "#oo#..#ooooowo#..", "#oo#.#oooooowo#..", ".#oo##ooooowwo#..", "..#oooooooowwow#.", "...############.."],
  tail: ["...........#..#..", "..........#o##o#.", "..........#oooo#.", ".........##o#o#o#", ".........#ooowwo#", ".##.....##oowwww#", "#oo#...#oooowww#.", "#oo#..#oooooww#..", ".#o#..#oooooww#..", ".#oo#.#ooooowo#..", "..#oo#oooooowo#..", "...#oooooooowwo#.", "...#oooooooowwow#", "....############."],
  walk: [".................", "#............#..#", "#o#.........#o##o", ".#o#........#oooo", "..#o########oo#o#", "..#ooooooooooowwo", "...#oooooooooowww", "...#ooooooooowww#", "...#oowwwwwwoow#.", "..#oo#....#oo#...", "..#o#......#o#...", ".#ww#......#ww#..", ".###.......###...", "................."],
  step: [".................", "#............#..#", "#o#.........#o##o", ".#o#........#oooo", "..#o########oo#o#", "..#ooooooooooowwo", "...#oooooooooowww", "...#ooooooooowww#", "...#oowwwwwwoow#.", "....#oo#..#oo#...", "....#oo#.#oo#....", "...#ww#..#ww#....", "...####..####....", "................."],
} as const;
export type CatFrame = keyof typeof CAT;
export const cat = (frame: CatFrame, m: Mood) => sheet(17, 14, (c) => {
  const colors: Record<string, string> = { "#": m.night ? "#0b1626" : "#3a2318", o: m.night ? "#c47a45" : "#e9924f", w: m.night ? "#cdd5de" : "#fffaf0" };
  CAT[frame].forEach((row, y) => [...row].forEach((ch, x) => { if (colors[ch]) box(c, colors[ch], x, y, 1, 1); }));
});

/** Bounces over whatever can be touched. */
export const arrow = () => sheet(11, 11, (c) => { for (let y = 0; y < 9; y++) { const w = y < 3 ? 11 : 11 - (y - 2) * 2 + 1; if (w > 0) box(c, "#101f31", 5.5 - w / 2, y, w, 1); } for (let y = 1; y < 6; y++) { const w = y < 3 ? 9 : 9 - (y - 2) * 2; if (w > 0) box(c, "#ffc94d", 5.5 - w / 2, y, w, 1); } });
