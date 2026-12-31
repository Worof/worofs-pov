/** [frequency in Hz, start in seconds, length in seconds, slide to in Hz] */
export type Note = readonly [hz: number, at: number, length: number, to?: number];
export interface Tune {
  wave: OscillatorType | "noise";
  volume: number;
  notes: readonly Note[];
}

/** Short original sounds, written as notes and played by the browser. There are no audio files. */
export const TUNES = {
  move: { wave: "square", volume: 0.025, notes: [[440, 0, 0.03]] },
  select: { wave: "square", volume: 0.05, notes: [[392, 0, 0.05], [587, 0.05, 0.08]] },
  back: { wave: "square", volume: 0.05, notes: [[587, 0, 0.05], [330, 0.05, 0.08]] },
  open: { wave: "triangle", volume: 0.12, notes: [[262, 0, 0.05], [330, 0.05, 0.05], [440, 0.1, 0.09]] },
  found: { wave: "square", volume: 0.055, notes: [[659, 0, 0.07], [880, 0.07, 0.07], [1175, 0.14, 0.18]] },
  win: { wave: "square", volume: 0.06, notes: [[523, 0, 0.1], [587, 0.1, 0.1], [784, 0.2, 0.1], [698, 0.32, 0.1], [880, 0.42, 0.1], [1047, 0.52, 0.4]] },
  start: { wave: "square", volume: 0.06, notes: [[330, 0, 0.08], [440, 0.09, 0.08], [554, 0.18, 0.08], [659, 0.27, 0.26]] },
  close: { wave: "triangle", volume: 0.14, notes: [[520, 0, 0.32, 110]] },
  arrive: { wave: "triangle", volume: 0.12, notes: [[130, 0, 0.3, 520]] },
  type: { wave: "square", volume: 0.018, notes: [[210, 0, 0.02]] },
  day: { wave: "triangle", volume: 0.13, notes: [[392, 0, 0.09], [494, 0.09, 0.09], [659, 0.18, 0.2]] },
  night: { wave: "triangle", volume: 0.13, notes: [[659, 0, 0.09], [494, 0.09, 0.09], [330, 0.18, 0.26]] },
  meow: { wave: "triangle", volume: 0.13, notes: [[520, 0, 0.1, 880], [880, 0.1, 0.28, 430]] },
  splash: { wave: "noise", volume: 0.06, notes: [[900, 0, 0.08], [500, 0.08, 0.16]] },
  coin: { wave: "square", volume: 0.05, notes: [[988, 0, 0.06], [1319, 0.06, 0.22]] },
  robot: { wave: "square", volume: 0.04, notes: [[330, 0, 0.05], [494, 0.09, 0.05], [392, 0.18, 0.05], [659, 0.27, 0.09]] },
  pour: { wave: "triangle", volume: 0.1, notes: [[220, 0, 0.5, 520], [784, 0.55, 0.12]] },
  keys: { wave: "square", volume: 0.03, notes: [[240, 0, 0.02], [210, 0.08, 0.02], [260, 0.15, 0.02], [220, 0.24, 0.02], [1175, 0.36, 0.16]] },
  ring: { wave: "square", volume: 0.04, notes: [[880, 0, 0.05], [988, 0.05, 0.05], [880, 0.1, 0.05], [988, 0.15, 0.05], [880, 0.34, 0.05], [988, 0.39, 0.05], [880, 0.44, 0.05]] },
  goggles: { wave: "sawtooth", volume: 0.03, notes: [[120, 0, 0.5, 960]] },
  loud: { wave: "sawtooth", volume: 0.045, notes: [[294, 0, 0.12], [392, 0.13, 0.26]] },
  shutter: { wave: "noise", volume: 0.09, notes: [[2400, 0, 0.035], [1500, 0.07, 0.05]] },
  lift: { wave: "square", volume: 0.045, notes: [[260, 0, 0.09, 520]] },
  drop: { wave: "square", volume: 0.045, notes: [[300, 0, 0.1, 90]] },
  wrong: { wave: "sawtooth", volume: 0.05, notes: [[196, 0, 0.11], [147, 0.12, 0.2]] },
  checkpoint: { wave: "square", volume: 0.035, notes: [[523, 0, 0.05], [784, 0.06, 0.09]] },
} as const satisfies Record<string, Tune>;

export type Sound = keyof typeof TUNES;
