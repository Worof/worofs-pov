"use client";
import { useSyncExternalStore } from "react";
import { TUNES, type Sound, type Tune } from "./tunes";

const KEY = "pov-sound";
const listeners = new Set<() => void>();
let on: boolean | null = null;
let audio: AudioContext | null = null;
let hiss: AudioBuffer | null = null;

/** Silent until the visitor asks for sound, and remembered after that. */
function enabled(): boolean {
  if (on === null) {
    try {
      on = localStorage.getItem(KEY) === "on";
    } catch {
      on = false;
    }
  }
  return on;
}

export function setSound(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {
    /* private mode: the choice lasts for this visit */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSound = () => useSyncExternalStore(subscribe, enabled, () => false);

function noise(ctx: AudioContext): AudioBuffer {
  if (hiss) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}

export function play(sound: Sound) {
  if (typeof window === "undefined" || !enabled() || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    // Browsers keep audio asleep until the first tap or key; a sound asked for before that is skipped, not saved up.
    if (audio.state !== "running") {
      const asked = performance.now();
      void audio.resume().then(() => { if (audio && performance.now() - asked < 250) perform(audio, TUNES[sound]); });
      return;
    }
    perform(audio, TUNES[sound]);
  } catch {
    /* no audio device: the site works without it */
  }
}

function perform(ctx: AudioContext, tune: Tune) {
  for (const [hz, at, length, to] of tune.notes) {
    const t = ctx.currentTime + at;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(tune.volume, t);
    gain.gain.setValueAtTime(tune.volume, t + length * 0.7);
    gain.gain.linearRampToValueAtTime(0.0001, t + length);
    gain.connect(ctx.destination);
    if (tune.wave === "noise") {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      source.buffer = noise(ctx);
      filter.type = "bandpass";
      filter.frequency.value = hz;
      source.connect(filter).connect(gain);
      source.start(t);
      source.stop(t + length);
    } else {
      const source = ctx.createOscillator();
      source.type = tune.wave;
      source.frequency.setValueAtTime(hz, t);
      if (to) source.frequency.exponentialRampToValueAtTime(to, t + length);
      source.connect(gain);
      source.start(t);
      source.stop(t + length + 0.01);
    }
  }
}
