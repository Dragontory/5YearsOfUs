import type { AmbienceId } from './catalog';
import { midiToFrequency, noteToMidi } from './notation';
import type { NoiseColor, Outputs, SynthKit } from './synth';

/**
 * The sounds of each place, made in code: steady beds (wind, the sea, a crowd, crickets)
 * and little sounds now and then (birds, gulls, a wind chime, dishes clinking).
 */

export type Bed =
  | {
      readonly kind: 'noise';
      readonly color: NoiseColor;
      readonly filter: BiquadFilterType;
      readonly freq: number;
      readonly q?: number;
      readonly gain: number;
      /** A slow rise and fall: how fast (Hz) and how much (0–1). */
      readonly sway?: { readonly rate: number; readonly depth: number };
    }
  | {
      readonly kind: 'crickets';
      readonly freq: number;
      readonly gain: number;
      readonly chirp: number;
    };

export const AMBIENT_SOUNDS = [
  'songbird',
  'tropical',
  'gull',
  'owl',
  'chime',
  'ball',
  'squeak',
  'scrape',
  'car',
  'bike-bell',
  'clink',
  'sizzle',
  'wave',
  'twinkle',
  'rustle',
  'train',
] as const;
export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];

export interface AmbientEvent {
  readonly sound: AmbientSound;
  /** Seconds between them, at random in this range. */
  readonly every: readonly [number, number];
  readonly gain: number;
}

export interface AmbienceLayer {
  readonly beds: readonly Bed[];
  readonly events: readonly AmbientEvent[];
}

export interface AmbienceRecipe extends AmbienceLayer {
  /** What it sounds like at night (or dusk), if different. */
  readonly night?: AmbienceLayer;
}

const ROOM: Bed = { kind: 'noise', color: 'brown', filter: 'lowpass', freq: 200, gain: 0.05 };
const WIND: Bed = {
  kind: 'noise',
  color: 'pink',
  filter: 'bandpass',
  freq: 500,
  q: 0.7,
  gain: 0.09,
  sway: { rate: 0.07, depth: 0.7 },
};
const BREEZE: Bed = {
  kind: 'noise',
  color: 'pink',
  filter: 'bandpass',
  freq: 900,
  q: 0.5,
  gain: 0.045,
  sway: { rate: 0.11, depth: 0.6 },
};
const MURMUR: Bed = {
  kind: 'noise',
  color: 'pink',
  filter: 'bandpass',
  freq: 650,
  q: 1.3,
  gain: 0.09,
  sway: { rate: 0.35, depth: 0.35 },
};
const CHATTER: Bed = {
  kind: 'noise',
  color: 'pink',
  filter: 'bandpass',
  freq: 1300,
  q: 2.2,
  gain: 0.05,
  sway: { rate: 0.55, depth: 0.5 },
};
const SEA: Bed = { kind: 'noise', color: 'brown', filter: 'lowpass', freq: 420, gain: 0.08 };
const CRICKETS: Bed = { kind: 'crickets', freq: 4300, gain: 0.012, chirp: 2.4 };
const HIGH_WIND: Bed = {
  kind: 'noise',
  color: 'pink',
  filter: 'bandpass',
  freq: 1500,
  q: 0.6,
  gain: 0.03,
  sway: { rate: 0.06, depth: 0.8 },
};

export const AMBIENCES: Readonly<Record<AmbienceId, AmbienceRecipe>> = {
  mvrc: {
    beds: [ROOM],
    events: [
      { sound: 'ball', every: [2.5, 6], gain: 0.5 },
      { sound: 'squeak', every: [4, 9], gain: 0.4 },
    ],
  },
  'ice-skating': {
    beds: [ROOM],
    events: [{ sound: 'scrape', every: [1.5, 4], gain: 0.5 }],
  },
  'beachwood-park': {
    beds: [WIND],
    events: [
      { sound: 'songbird', every: [2, 6], gain: 0.5 },
      { sound: 'rustle', every: [5, 11], gain: 0.4 },
    ],
  },
  cleveland: {
    beds: [BREEZE, { ...CRICKETS, gain: 0.006 }],
    events: [
      { sound: 'chime', every: [6, 14], gain: 0.5 },
      { sound: 'car', every: [12, 24], gain: 0.4 },
      { sound: 'songbird', every: [8, 16], gain: 0.3 },
    ],
  },
  zoo: {
    beds: [{ ...MURMUR, gain: 0.05 }, BREEZE],
    events: [
      { sound: 'songbird', every: [3, 7], gain: 0.45 },
      { sound: 'tropical', every: [6, 13], gain: 0.4 },
    ],
    night: {
      beds: [{ ...MURMUR, gain: 0.06 }, CRICKETS],
      events: [{ sound: 'chime', every: [8, 15], gain: 0.4 }],
    },
  },
  'ohio-state': {
    beds: [BREEZE, { ...CHATTER, gain: 0.03 }],
    events: [
      { sound: 'songbird', every: [3, 7], gain: 0.45 },
      { sound: 'bike-bell', every: [16, 32], gain: 0.4 },
    ],
  },
  'ucsd-san-diego': {
    beds: [BREEZE, { ...SEA, gain: 0.04 }],
    events: [
      { sound: 'wave', every: [6, 9], gain: 0.35 },
      { sound: 'gull', every: [7, 15], gain: 0.35 },
      { sound: 'songbird', every: [5, 11], gain: 0.35 },
    ],
  },
  disneyland: {
    beds: [MURMUR, CHATTER],
    events: [{ sound: 'train', every: [25, 45], gain: 0.4 }],
    night: {
      beds: [
        { ...MURMUR, gain: 0.06 },
        { ...CRICKETS, gain: 0.006 },
      ],
      events: [{ sound: 'train', every: [35, 60], gain: 0.3 }],
    },
  },
  'newport-beach': {
    beds: [SEA, BREEZE],
    events: [
      { sound: 'wave', every: [4, 7], gain: 0.6 },
      { sound: 'gull', every: [5, 12], gain: 0.45 },
    ],
    night: {
      beds: [SEA, BREEZE],
      events: [
        { sound: 'wave', every: [4.5, 7.5], gain: 0.55 },
        { sound: 'gull', every: [18, 35], gain: 0.25 },
      ],
    },
  },
  food: {
    beds: [{ ...MURMUR, gain: 0.11 }, CHATTER, ROOM],
    events: [
      { sound: 'clink', every: [1.2, 3.5], gain: 0.45 },
      { sound: 'sizzle', every: [4, 9], gain: 0.5 },
    ],
  },
  anniversary: {
    beds: [CRICKETS, { ...BREEZE, gain: 0.03 }],
    events: [
      { sound: 'chime', every: [8, 16], gain: 0.45 },
      { sound: 'owl', every: [20, 40], gain: 0.4 },
    ],
  },
  'next-chapter': {
    beds: [HIGH_WIND],
    events: [{ sound: 'twinkle', every: [1.5, 4], gain: 0.5 }],
  },
};

const note = (name: string): number => midiToFrequency(noteToMidi(name) ?? 60);
const CHIME_NOTES = ['C6', 'D6', 'E6', 'G6', 'A6'].map(note);
const TWINKLE_NOTES = ['C7', 'D7', 'E7', 'G7', 'A7'].map(note);
const random = (min: number, max: number): number => min + Math.random() * (max - min);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** Starts a steady bed; returns a function that stops it. */
export function startBed(kit: SynthKit, bed: Bed, out: AudioNode, at: number): () => void {
  const ctx = kit.ctx;
  const level = ctx.createGain();
  level.gain.value = bed.gain;
  level.connect(out);
  const stoppers: (() => void)[] = [];
  const lfo = (rate: number, depth: number, param: AudioParam, type: OscillatorType = 'sine') => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = rate;
    const amount = ctx.createGain();
    amount.gain.value = depth;
    osc.connect(amount);
    amount.connect(param);
    osc.start(at);
    stoppers.push(() => osc.stop());
  };
  if (bed.kind === 'noise') {
    const source = ctx.createBufferSource();
    source.buffer = kit.noiseBuffer(bed.color);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = bed.filter;
    filter.frequency.value = bed.freq;
    filter.Q.value = bed.q ?? 0.7;
    const sway = ctx.createGain();
    sway.gain.value = 1;
    source.connect(filter);
    filter.connect(sway);
    sway.connect(level);
    if (bed.sway) {
      // Two slow waves at odd rates, so the rise and fall never quite repeats.
      lfo(bed.sway.rate, bed.sway.depth * 0.6, sway.gain);
      lfo(bed.sway.rate * 2.37, bed.sway.depth * 0.4, sway.gain);
    }
    source.start(at, Math.random() * 2);
    stoppers.push(() => source.stop());
  } else {
    // A cricket: a high tone pulsed quickly, in little chirps.
    const tone = ctx.createOscillator();
    tone.frequency.value = bed.freq;
    const pulse = ctx.createGain();
    pulse.gain.value = 0.5;
    const chirp = ctx.createGain();
    chirp.gain.value = 0.5;
    tone.connect(pulse);
    pulse.connect(chirp);
    chirp.connect(level);
    lfo(32, 0.5, pulse.gain, 'square');
    lfo(bed.chirp, 0.5, chirp.gain, 'square');
    tone.start(at);
    stoppers.push(() => tone.stop());
    // A second cricket further off, a little out of step.
    const far = ctx.createOscillator();
    far.frequency.value = bed.freq * 1.07;
    const farPulse = ctx.createGain();
    farPulse.gain.value = 0.25;
    const farChirp = ctx.createGain();
    farChirp.gain.value = 0.5;
    far.connect(farPulse);
    farPulse.connect(farChirp);
    farChirp.connect(level);
    lfo(29, 0.25, farPulse.gain, 'square');
    lfo(bed.chirp * 0.83, 0.5, farChirp.gain, 'square');
    far.start(at);
    stoppers.push(() => far.stop());
  }
  return () => {
    for (const stop of stoppers) {
      try {
        stop();
      } catch {
        // Already stopped.
      }
    }
    level.disconnect();
  };
}

/** Plays one of the little sounds of a place. */
export function playAmbientSound(
  kit: SynthKit,
  sound: AmbientSound,
  at: number,
  out: Outputs,
  gain: number,
): void {
  const pan = random(-0.8, 0.8);
  const tone = kit.tone.bind(kit);
  const noise = kit.noiseBurst.bind(kit);
  switch (sound) {
    case 'songbird': {
      const base = random(2600, 4200);
      const count = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        const t = at + i * random(0.08, 0.16);
        const up = Math.random() < 0.5;
        tone({
          at: t,
          freq: base * (up ? 0.8 : 1.1),
          glideTo: base * (up ? 1.15 : 0.75),
          glideTime: 0.07,
          attack: 0.01,
          decay: 0.07,
          peak: 0.05 * gain,
          out,
          pan,
          reverb: 0.3,
        });
      }
      break;
    }
    case 'tropical':
      for (let i = 0; i < 2; i++) {
        const t = at + i * 0.45;
        tone({
          at: t,
          freq: 1200,
          glideTo: 2300,
          glideTime: 0.15,
          attack: 0.02,
          decay: 0.15,
          peak: 0.04 * gain,
          out,
          pan,
          reverb: 0.3,
        });
        tone({
          at: t + 0.17,
          freq: 2200,
          glideTo: 1400,
          glideTime: 0.15,
          attack: 0.01,
          decay: 0.16,
          peak: 0.035 * gain,
          out,
          pan,
          reverb: 0.3,
        });
      }
      break;
    case 'gull':
      tone({
        at,
        freq: 1500,
        glideTo: 950,
        glideTime: 0.28,
        type: 'triangle',
        attack: 0.03,
        decay: 0.28,
        peak: 0.035 * gain,
        filter: { type: 'lowpass', freq: 2200 },
        out,
        pan,
        reverb: 0.4,
      });
      tone({
        at: at + 0.35,
        freq: 1400,
        glideTo: 1000,
        glideTime: 0.18,
        type: 'triangle',
        attack: 0.02,
        decay: 0.18,
        peak: 0.025 * gain,
        filter: { type: 'lowpass', freq: 2200 },
        out,
        pan,
        reverb: 0.4,
      });
      break;
    case 'owl':
      tone({
        at,
        freq: 390,
        glideTo: 350,
        glideTime: 0.3,
        attack: 0.06,
        decay: 0.32,
        peak: 0.06 * gain,
        out,
        pan,
        reverb: 0.6,
      });
      tone({
        at: at + 0.55,
        freq: 380,
        glideTo: 330,
        glideTime: 0.5,
        attack: 0.08,
        decay: 0.55,
        peak: 0.06 * gain,
        out,
        pan,
        reverb: 0.6,
      });
      break;
    case 'chime': {
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const freq = pick(CHIME_NOTES);
        const t = at + i * random(0.2, 0.5);
        tone({ at: t, freq, decay: 2.5, peak: 0.025 * gain, out, pan, reverb: 0.7 });
        tone({ at: t, freq: freq * 2.76, decay: 0.8, peak: 0.008 * gain, out, pan, reverb: 0.7 });
      }
      break;
    }
    case 'ball': {
      // A rally on another court: a few hits back and forth.
      const hits = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < hits; i++) {
        const t = at + i * random(0.8, 1.1);
        const side = i % 2 === 0 ? pan : -pan * 0.6;
        tone({
          at: t,
          freq: 640,
          glideTo: 290,
          glideTime: 0.04,
          decay: 0.05,
          peak: 0.07 * gain,
          out,
          pan: side,
          reverb: 0.7,
        });
      }
      break;
    }
    case 'squeak':
      tone({
        at,
        freq: 2200,
        glideTo: 2900,
        glideTime: 0.06,
        decay: 0.06,
        peak: 0.02 * gain,
        out,
        pan,
        reverb: 0.5,
      });
      break;
    case 'scrape':
      noise({
        at,
        filter: { type: 'bandpass', freq: random(3000, 4500), q: 1.2, to: random(2200, 3200) },
        attack: 0.15,
        decay: random(0.4, 0.8),
        peak: 0.05 * gain,
        out,
        pan,
        reverb: 0.5,
      });
      break;
    case 'car':
      noise({
        at,
        color: 'brown',
        filter: { type: 'lowpass', freq: 500, to: 300 },
        attack: 1.6,
        decay: 2.2,
        peak: 0.08 * gain,
        out,
        pan,
      });
      break;
    case 'bike-bell':
      for (const offset of [0, 0.18]) {
        tone({
          at: at + offset,
          freq: 2700,
          decay: 0.45,
          peak: 0.025 * gain,
          out,
          pan,
          reverb: 0.3,
        });
        tone({ at: at + offset, freq: 3900, decay: 0.2, peak: 0.01 * gain, out, pan, reverb: 0.3 });
      }
      break;
    case 'clink': {
      const freq = random(2200, 3400);
      tone({ at, freq, decay: 0.22, peak: 0.025 * gain, out, pan, reverb: 0.4 });
      tone({ at, freq: freq * 2.4, decay: 0.08, peak: 0.01 * gain, out, pan, reverb: 0.4 });
      break;
    }
    case 'sizzle':
      noise({
        at,
        filter: { type: 'highpass', freq: 3500 },
        attack: 0.3,
        decay: 1.6,
        peak: 0.022 * gain,
        out,
        pan,
      });
      for (let i = 0; i < 10; i++) {
        noise({
          at: at + Math.random() * 1.6,
          filter: { type: 'highpass', freq: 6000 },
          decay: 0.01,
          peak: 0.02 * gain,
          out,
          pan,
        });
      }
      break;
    case 'wave':
      noise({
        at,
        color: 'pink',
        filter: { type: 'lowpass', freq: 300, to: 1500 },
        attack: 2.2,
        decay: 0.01,
        peak: 0.12 * gain,
        out,
        pan: pan * 0.5,
      });
      noise({
        at: at + 2.2,
        color: 'pink',
        filter: { type: 'lowpass', freq: 1500, to: 400 },
        attack: 0.05,
        decay: 3.4,
        peak: 0.12 * gain,
        out,
        pan: pan * 0.5,
      });
      break;
    case 'twinkle': {
      const freq = pick(TWINKLE_NOTES);
      tone({ at, freq, decay: 1.5, peak: 0.015 * gain, out, pan, reverb: 0.8 });
      break;
    }
    case 'rustle':
      noise({
        at,
        color: 'pink',
        filter: { type: 'bandpass', freq: 2600, q: 0.8 },
        attack: 0.35,
        decay: 0.9,
        peak: 0.03 * gain,
        out,
        pan,
      });
      break;
    case 'train':
      for (const freq of [523, 659]) {
        tone({ at, freq, attack: 0.1, decay: 1.1, peak: 0.015 * gain, out, pan, reverb: 0.6 });
      }
      noise({
        at,
        filter: { type: 'bandpass', freq: 1100, q: 1.5 },
        attack: 0.1,
        decay: 1,
        peak: 0.012 * gain,
        out,
        pan,
        reverb: 0.6,
      });
      break;
  }
}
