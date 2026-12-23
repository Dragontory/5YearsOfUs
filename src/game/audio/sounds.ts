import type { SoundId } from './catalog';
import { midiToFrequency, noteToMidi } from './notation';
import type { Outputs, SynthKit } from './synth';

/** How a sound effect is asked for. */
export interface SoundOptions {
  /** 0–1 (or a little more), on top of the sound volume. */
  readonly volume?: number;
  /** Playback rate: 1 as made, 2 an octave up. */
  readonly pitch?: number;
  /** −1 (left) to 1 (right). */
  readonly pan?: number;
}

interface Context {
  readonly kit: SynthKit;
  readonly at: number;
  readonly out: Outputs;
  readonly v: number;
  readonly p: number;
  readonly pan: number;
}

type Recipe = (c: Context) => void;

const note = (name: string): number => midiToFrequency(noteToMidi(name) ?? 60);
/** A little random variety, so repeated sounds don't sound mechanical. */
const jitter = (amount: number): number => 1 + (Math.random() * 2 - 1) * amount;
const PENTATONIC_HIGH = ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7'].map(note);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

function bell(
  c: Context,
  freq: number,
  at: number,
  decay: number,
  peak: number,
  reverb = 0.5,
): void {
  c.kit.tone({ at, freq, decay, peak: peak * c.v, out: c.out, reverb, pan: c.pan });
  c.kit.tone({
    at,
    freq: freq * 2.76,
    decay: decay * 0.35,
    peak: peak * 0.3 * c.v,
    out: c.out,
    reverb,
    pan: c.pan,
  });
}

function footstep(c: Context, base: Partial<Parameters<SynthKit['noiseBurst']>[0]>): void {
  c.kit.noiseBurst({
    at: c.at,
    out: c.out,
    pan: c.pan,
    ...base,
    peak: (base.peak ?? 0.2) * c.v * jitter(0.25),
    filter: base.filter
      ? { ...base.filter, freq: base.filter.freq * c.p * jitter(0.12) }
      : undefined,
  });
}

/** Each sound effect, made in code (any can be replaced by a recording). */
export const SOUND_RECIPES: Readonly<Record<SoundId, Recipe>> = {
  'step-grass': (c) => {
    footstep(c, {
      color: 'pink',
      filter: { type: 'bandpass', freq: 1500, q: 0.9 },
      decay: 0.07,
      peak: 0.2,
    });
    footstep(c, { filter: { type: 'highpass', freq: 4500 }, decay: 0.03, peak: 0.05 });
  },
  'step-dirt': (c) => {
    footstep(c, {
      color: 'pink',
      filter: { type: 'bandpass', freq: 900, q: 1 },
      decay: 0.07,
      peak: 0.26,
    });
    footstep(c, { filter: { type: 'bandpass', freq: 3200, q: 1 }, decay: 0.025, peak: 0.06 });
  },
  'step-sand': (c) => {
    footstep(c, {
      color: 'pink',
      filter: { type: 'lowpass', freq: 1100 },
      attack: 0.015,
      decay: 0.1,
      peak: 0.24,
    });
  },
  'step-wood': (c) => {
    c.kit.tone({
      at: c.at,
      freq: 190 * c.p * jitter(0.06),
      type: 'triangle',
      decay: 0.07,
      peak: 0.2 * c.v,
      out: c.out,
      pan: c.pan,
    });
    footstep(c, { filter: { type: 'bandpass', freq: 700, q: 2 }, decay: 0.05, peak: 0.16 });
  },
  'step-hard': (c) => {
    footstep(c, { filter: { type: 'highpass', freq: 2400 }, decay: 0.025, peak: 0.14 });
    c.kit.tone({
      at: c.at,
      freq: 120 * c.p * jitter(0.08),
      decay: 0.05,
      peak: 0.16 * c.v,
      out: c.out,
      pan: c.pan,
    });
  },
  'step-carpet': (c) => {
    footstep(c, {
      color: 'brown',
      filter: { type: 'lowpass', freq: 500 },
      decay: 0.06,
      peak: 0.22,
    });
  },
  'step-star': (c) => {
    bell(c, pick(PENTATONIC_HIGH) * 0.5, c.at, 0.6, 0.07, 0.7);
  },
  skate: (c) => {
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'bandpass', freq: 4200 * c.p, q: 1.5, to: 2600 * c.p },
      attack: 0.03,
      decay: 0.3,
      peak: 0.1 * c.v * jitter(0.2),
      out: c.out,
      pan: c.pan,
    });
  },
  interact: (c) => {
    c.kit.tone({
      at: c.at,
      freq: 660 * c.p,
      glideTo: 990 * c.p,
      glideTime: 0.06,
      decay: 0.09,
      peak: 0.12 * c.v,
      out: c.out,
    });
  },
  talk: (c) => talkBlip(c, 440),
  'talk-her': (c) => talkBlip(c, 600),
  'talk-him': (c) => talkBlip(c, 300),
  memory: (c) => {
    ['C6', 'E6', 'G6', 'C7'].forEach((name, i) =>
      bell(c, note(name) * c.p, c.at + i * 0.075, 1.1, 0.13),
    );
    c.kit.noiseBurst({
      at: c.at + 0.25,
      filter: { type: 'highpass', freq: 8000 },
      attack: 0.1,
      decay: 0.9,
      peak: 0.03 * c.v,
      out: c.out,
      reverb: 0.6,
    });
  },
  'chapter-complete': (c) => {
    const lead = (name: string, at: number, decay: number): void =>
      c.kit.tone({
        at,
        freq: note(name),
        type: 'triangle',
        decay,
        peak: 0.14 * c.v,
        out: c.out,
        reverb: 0.4,
      });
    lead('C5', c.at, 0.25);
    lead('E5', c.at + 0.12, 0.25);
    lead('G5', c.at + 0.24, 0.25);
    for (const name of ['C5', 'E5', 'G5', 'C6']) lead(name, c.at + 0.42, 1.4);
    bell(c, note('C7'), c.at + 0.42, 1.6, 0.06, 0.6);
  },
  spotted: (c) => {
    bell(c, note('G5'), c.at, 0.4, 0.1, 0.3);
    bell(c, note('C6'), c.at + 0.1, 0.6, 0.1, 0.3);
  },
  'menu-move': (c) => {
    c.kit.tone({ at: c.at, freq: 880 * c.p, decay: 0.035, peak: 0.06 * c.v, out: c.out });
  },
  'menu-select': (c) => {
    c.kit.tone({ at: c.at, freq: 660, decay: 0.06, peak: 0.08 * c.v, out: c.out });
    c.kit.tone({ at: c.at + 0.055, freq: 990, decay: 0.12, peak: 0.08 * c.v, out: c.out });
  },
  'menu-back': (c) => {
    c.kit.tone({
      at: c.at,
      freq: 700,
      glideTo: 440,
      glideTime: 0.08,
      decay: 0.1,
      peak: 0.07 * c.v,
      out: c.out,
    });
  },
  'menu-open': (c) => {
    bell(c, note('E6'), c.at, 0.35, 0.05, 0.3);
    bell(c, note('G6'), c.at + 0.05, 0.45, 0.05, 0.3);
  },
  photo: (c) => {
    for (const offset of [0, 0.07]) {
      c.kit.noiseBurst({
        at: c.at + offset,
        filter: { type: 'highpass', freq: 3000 },
        decay: 0.02,
        peak: 0.12 * c.v,
        out: c.out,
      });
    }
  },
  page: (c) => {
    c.kit.noiseBurst({
      at: c.at,
      color: 'pink',
      filter: { type: 'bandpass', freq: 1800, q: 0.8, to: 3600 },
      attack: 0.03,
      decay: 0.14,
      peak: 0.12 * c.v,
      out: c.out,
    });
  },
  travel: (c) => {
    c.kit.noiseBurst({
      at: c.at,
      color: 'pink',
      filter: { type: 'bandpass', freq: 400, q: 0.9, to: 1800 },
      attack: 0.25,
      decay: 0.45,
      peak: 0.12 * c.v,
      out: c.out,
      reverb: 0.3,
    });
  },
  'title-card': (c) => {
    bell(c, note('C6'), c.at, 1.4, 0.07, 0.7);
    bell(c, note('G6'), c.at + 0.12, 1.4, 0.05, 0.7);
  },
  blocked: (c) => {
    c.kit.tone({ at: c.at, freq: 160, decay: 0.1, peak: 0.16 * c.v, out: c.out });
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'lowpass', freq: 300 },
      decay: 0.06,
      peak: 0.12 * c.v,
      out: c.out,
    });
  },
  sparkle: (c) => {
    for (let i = 0; i < 5; i++) bell(c, pick(PENTATONIC_HIGH), c.at + i * 0.055, 0.35, 0.045, 0.6);
  },
  hearts: (c) => {
    ['E6', 'G6', 'B6'].forEach((name, i) =>
      c.kit.tone({
        at: c.at + i * 0.12,
        freq: note(name),
        decay: 0.5,
        peak: 0.06 * c.v,
        vibrato: { rate: 6, depth: 8 },
        out: c.out,
        reverb: 0.6,
      }),
    );
  },
  lights: (c) => {
    bell(c, pick(PENTATONIC_HIGH) * c.p, c.at, 0.25, 0.035, 0.5);
  },
  'firework-launch': (c) => {
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'bandpass', freq: 900, q: 2, to: 3200 },
      attack: 0.15,
      decay: 0.7,
      peak: 0.05 * c.v,
      out: c.out,
      pan: c.pan,
    });
    c.kit.tone({
      at: c.at,
      freq: 700,
      glideTo: 1900,
      glideTime: 0.8,
      attack: 0.1,
      decay: 0.75,
      peak: 0.018 * c.v,
      out: c.out,
      pan: c.pan,
    });
  },
  'firework-burst': (c) => {
    c.kit.noiseBurst({
      at: c.at,
      color: 'brown',
      filter: { type: 'lowpass', freq: 380 * c.p },
      decay: 1.3,
      peak: 0.55 * c.v,
      out: c.out,
      reverb: 0.5,
      pan: c.pan,
    });
    for (let i = 0; i < 14; i++) {
      c.kit.noiseBurst({
        at: c.at + 0.15 + Math.random() * 0.9,
        filter: { type: 'highpass', freq: 5000 },
        decay: 0.02 + Math.random() * 0.02,
        peak: (0.02 + Math.random() * 0.03) * c.v,
        out: c.out,
        pan: c.pan + (Math.random() - 0.5) * 0.4,
      });
    }
  },
  star: (c) => {
    ['G6', 'A6', 'C7', 'E7'].forEach((name, i) =>
      bell(c, note(name), c.at + i * 0.06, 1.2, 0.08, 0.7),
    );
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'highpass', freq: 8000 },
      attack: 0.2,
      decay: 1.2,
      peak: 0.03 * c.v,
      out: c.out,
      reverb: 0.7,
    });
  },
  secret: (c) => {
    ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7'].forEach((name, i) =>
      bell(c, note(name), c.at + i * 0.24, 1.8, 0.07, 0.8),
    );
    for (const name of ['C4', 'G4', 'E5']) {
      c.kit.tone({
        at: c.at,
        freq: note(name),
        type: 'sawtooth',
        attack: 1.2,
        decay: 2.4,
        peak: 0.025 * c.v,
        filter: { type: 'lowpass', freq: 1200 },
        out: c.out,
        reverb: 0.8,
      });
    }
  },
  stair: (c) => {
    bell(c, note('C6') * c.p, c.at, 0.7, 0.08, 0.7);
  },
  card: (c) => {
    SOUND_RECIPES.page(c);
    ['C6', 'E6', 'G6'].forEach((name, i) =>
      bell(c, note(name), c.at + 0.15 + i * 0.05, 1.2, 0.05, 0.6),
    );
  },
  envelope: (c) => {
    c.kit.tone({
      at: c.at,
      freq: 320,
      glideTo: 120,
      glideTime: 0.08,
      decay: 0.1,
      peak: 0.22 * c.v,
      out: c.out,
    });
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'highpass', freq: 2000 },
      decay: 0.02,
      peak: 0.1 * c.v,
      out: c.out,
    });
    c.kit.noiseBurst({
      at: c.at + 0.18,
      color: 'pink',
      filter: { type: 'bandpass', freq: 2200, q: 0.7, to: 3000 },
      attack: 0.08,
      decay: 0.3,
      peak: 0.09 * c.v,
      out: c.out,
    });
  },
  crumple: (c) => {
    for (let i = 0; i < 9; i++) {
      c.kit.noiseBurst({
        at: c.at + Math.random() * 0.7,
        filter: { type: 'bandpass', freq: 2500 + Math.random() * 3000, q: 1.2 },
        decay: 0.03 + Math.random() * 0.05,
        peak: (0.05 + Math.random() * 0.06) * c.v,
        out: c.out,
      });
    }
  },
  unfold: (c) => {
    c.kit.noiseBurst({
      at: c.at,
      color: 'pink',
      filter: { type: 'bandpass', freq: 1400, q: 0.7, to: 3200 },
      attack: 0.3,
      decay: 0.6,
      peak: 0.1 * c.v,
      out: c.out,
    });
    bell(c, note('E6'), c.at + 0.6, 1.4, 0.04, 0.7);
  },
  telescope: (c) => {
    c.kit.tone({
      at: c.at,
      freq: 300,
      glideTo: 620,
      glideTime: 0.4,
      attack: 0.08,
      decay: 0.4,
      peak: 0.05 * c.v,
      filter: { type: 'lowpass', freq: 1200 },
      out: c.out,
    });
    for (let i = 0; i < 4; i++)
      bell(c, pick(PENTATONIC_HIGH), c.at + 0.3 + i * 0.12, 0.8, 0.03, 0.8);
  },
  'tennis-hit': (c) => {
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'bandpass', freq: 1500, q: 1 },
      decay: 0.03,
      peak: 0.28 * c.v,
      out: c.out,
    });
    c.kit.tone({
      at: c.at,
      freq: 720,
      glideTo: 300,
      glideTime: 0.04,
      decay: 0.06,
      peak: 0.22 * c.v,
      out: c.out,
    });
  },
  'tennis-bounce': (c) => {
    c.kit.tone({
      at: c.at,
      freq: 260,
      glideTo: 150,
      glideTime: 0.05,
      decay: 0.05,
      peak: 0.16 * c.v,
      out: c.out,
    });
    c.kit.noiseBurst({
      at: c.at,
      filter: { type: 'lowpass', freq: 800 },
      decay: 0.03,
      peak: 0.08 * c.v,
      out: c.out,
    });
  },
  dish: (c) => {
    c.kit.tone({
      at: c.at,
      freq: 520,
      glideTo: 780,
      glideTime: 0.05,
      decay: 0.1,
      peak: 0.12 * c.v,
      out: c.out,
    });
    c.kit.tone({ at: c.at + 0.02, freq: 2400, decay: 0.15, peak: 0.03 * c.v, out: c.out });
  },
  kitten: (c) => {
    const at = c.at;
    const osc = c.kit.oscillator('triangle', 650 * c.p, at);
    osc.frequency.exponentialRampToValueAtTime(1050 * c.p, at + 0.12);
    osc.frequency.exponentialRampToValueAtTime(760 * c.p, at + 0.38);
    const filter = c.kit.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, at);
    filter.frequency.linearRampToValueAtTime(2400, at + 0.15);
    filter.frequency.linearRampToValueAtTime(1500, at + 0.38);
    const gain = c.kit.ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.14 * c.v, at + 0.04);
    gain.gain.setTargetAtTime(0, at + 0.3, 0.05);
    osc.connect(filter);
    filter.connect(gain);
    c.kit.route(gain, c.out, 0.2);
    osc.start(at);
    osc.stop(at + 0.55);
  },
};

/** A soft blip as letters appear; each speaker has their own pitch. */
function talkBlip(c: Context, base: number): void {
  const steps = [0, 2, 4, 7, 9];
  const freq = base * 2 ** (pick(steps) / 12) * c.p;
  c.kit.tone({
    at: c.at,
    freq,
    type: 'triangle',
    decay: 0.045,
    peak: 0.06 * c.v,
    filter: { type: 'lowpass', freq: 2400 },
    out: c.out,
  });
}

/**
 * Each sound's level, in decibels up or down from how its recipe makes it: measured
 * (dev/audio.html, "Check levels") so footsteps and blips sit softly under the music and
 * the big moments ring out, without any of them clipping.
 */
export const SOUND_TRIM_DB: Readonly<Record<SoundId, number>> = {
  'step-grass': 9,
  'step-dirt': 12,
  'step-sand': 4,
  'step-wood': 0,
  'step-hard': -3,
  'step-carpet': 9,
  'step-star': 4,
  skate: 12,
  interact: 2.5,
  talk: 5,
  'talk-her': 5,
  'talk-him': 5,
  memory: 2,
  'chapter-complete': 1,
  spotted: 5,
  'menu-move': 4.5,
  'menu-select': 4,
  'menu-back': 4.5,
  'menu-open': 4,
  photo: 5,
  page: 13,
  travel: 13,
  'title-card': 2.5,
  blocked: 0,
  sparkle: 5,
  hearts: 5,
  lights: 9,
  'firework-launch': 11,
  'firework-burst': 4,
  star: 2.5,
  secret: 6,
  stair: 3.5,
  card: 4,
  envelope: -2,
  crumple: 13,
  unfold: 7,
  telescope: 6,
  'tennis-hit': -1,
  'tennis-bounce': 1,
  dish: 2.5,
  kitten: 8,
};

export function playRecipe(
  id: SoundId,
  kit: SynthKit,
  at: number,
  out: Outputs,
  options: SoundOptions = {},
): void {
  SOUND_RECIPES[id]({
    kit,
    at,
    out,
    v: (options.volume ?? 1) * 10 ** (SOUND_TRIM_DB[id] / 20),
    p: options.pitch ?? 1,
    pan: options.pan ?? 0,
  });
}
