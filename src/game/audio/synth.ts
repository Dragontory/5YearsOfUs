import { midiToFrequency } from './notation';
import type { DrumId, InstrumentId } from './songs';

/**
 * The instruments and sound-making helpers, made from oscillators and noise with the
 * Web Audio API: no recordings, so everything is original and nothing has to download.
 */

/** Where a sound goes: straight out, and (optionally) to the reverb. */
export interface Outputs {
  readonly dry: AudioNode;
  readonly wet: AudioNode | null;
}

export type NoiseColor = 'white' | 'pink' | 'brown';

interface Envelope {
  readonly attack?: number;
  /** Seconds to fade to silence after the attack. */
  readonly decay?: number;
  readonly peak?: number;
}

export interface ToneOptions extends Envelope {
  readonly at: number;
  readonly freq: number;
  readonly type?: OscillatorType | 'pulse';
  readonly out: Outputs;
  readonly reverb?: number;
  readonly pan?: number;
  /** Slide to this frequency over `glideTime` seconds. */
  readonly glideTo?: number;
  readonly glideTime?: number;
  readonly filter?: { readonly type: BiquadFilterType; readonly freq: number; readonly q?: number };
  readonly vibrato?: { readonly rate: number; readonly depth: number };
}

export interface NoiseOptions extends Envelope {
  readonly at: number;
  readonly color?: NoiseColor;
  readonly out: Outputs;
  readonly reverb?: number;
  readonly pan?: number;
  readonly filter?: {
    readonly type: BiquadFilterType;
    readonly freq: number;
    readonly q?: number;
    /** Sweep the filter to this frequency over the sound. */
    readonly to?: number;
  };
}

const SILENT = 0.0001;

/**
 * Builds sounds on one audio context. Noise and the reverb's echo are made once and
 * reused; every note makes its own short-lived nodes, which the browser frees after.
 */
export class SynthKit {
  readonly ctx: BaseAudioContext;
  private readonly noise = new Map<NoiseColor, AudioBuffer>();
  private pulseWave: PeriodicWave | null = null;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
  }

  /** A reverb (a generated hall echo), to feed `wet` sends into. */
  createReverb(seconds = 2.6): ConvolverNode {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const t = i / ctx.sampleRate;
        // Darker as it fades: a gentle low-pass on decaying noise.
        smooth += (Math.random() * 2 - 1 - smooth) * (0.6 - 0.4 * (i / length));
        data[i] = smooth * Math.exp(-t * 2.4) * (i < 64 ? i / 64 : 1);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = buffer;
    return convolver;
  }

  noiseBuffer(color: NoiseColor): AudioBuffer {
    const cached = this.noise.get(color);
    if (cached) return cached;
    const ctx = this.ctx;
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let brown = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (color === 'white') {
        data[i] = white * 0.5;
      } else if (color === 'pink') {
        // Paul Kellet's economical pink filter.
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      } else {
        brown = (brown + 0.02 * white) / 1.02;
        data[i] = brown * 3;
      }
    }
    this.noise.set(color, buffer);
    return buffer;
  }

  private pulse(): PeriodicWave {
    if (this.pulseWave) return this.pulseWave;
    // A 25% pulse, the classic soft chiptune voice.
    const harmonics = 24;
    const real = new Float32Array(harmonics);
    const imag = new Float32Array(harmonics);
    for (let n = 1; n < harmonics; n++) {
      real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25);
    }
    this.pulseWave = this.ctx.createPeriodicWave(real, imag);
    return this.pulseWave;
  }

  oscillator(type: OscillatorType | 'pulse', freq: number, at: number): OscillatorNode {
    const osc = this.ctx.createOscillator();
    if (type === 'pulse') osc.setPeriodicWave(this.pulse());
    else osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    return osc;
  }

  /** Sends a node out (panned), and some of it to the reverb. */
  route(node: AudioNode, out: Outputs, reverb = 0, pan = 0): void {
    let last: AudioNode = node;
    if (pan !== 0 && 'createStereoPanner' in this.ctx) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      last = panner;
    }
    last.connect(out.dry);
    if (out.wet && reverb > 0) {
      const send = this.ctx.createGain();
      send.gain.value = reverb;
      last.connect(send);
      send.connect(out.wet);
    }
  }

  /** A short sound that rises and fades away: most sound effects. */
  tone(options: ToneOptions): void {
    const { at, freq, out } = options;
    const attack = options.attack ?? 0.005;
    const decay = options.decay ?? 0.3;
    const osc = this.oscillator(options.type ?? 'sine', freq, at);
    if (options.glideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(1, options.glideTo),
        at + (options.glideTime ?? attack + decay),
      );
    }
    if (options.vibrato) this.vibrato(osc.frequency, options.vibrato, at, at + attack + decay);
    const gain = this.ctx.createGain();
    pluck(gain.gain, at, attack, decay, options.peak ?? 0.3);
    let head: AudioNode = osc;
    if (options.filter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = options.filter.type;
      filter.frequency.value = options.filter.freq;
      filter.Q.value = options.filter.q ?? 0.7;
      osc.connect(filter);
      head = filter;
    }
    head.connect(gain);
    this.route(gain, out, options.reverb, options.pan);
    osc.start(at);
    osc.stop(at + attack + decay + 0.05);
  }

  /** A burst of noise: footsteps, rustles, swooshes, waves. */
  noiseBurst(options: NoiseOptions): void {
    const { at, out } = options;
    const attack = options.attack ?? 0.005;
    const decay = options.decay ?? 0.2;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(options.color ?? 'white');
    source.loop = true;
    const gain = this.ctx.createGain();
    pluck(gain.gain, at, attack, decay, options.peak ?? 0.3);
    let head: AudioNode = source;
    if (options.filter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = options.filter.type;
      filter.frequency.setValueAtTime(options.filter.freq, at);
      if (options.filter.to !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(options.filter.to, at + attack + decay);
      }
      filter.Q.value = options.filter.q ?? 0.7;
      source.connect(filter);
      head = filter;
    }
    head.connect(gain);
    this.route(gain, out, options.reverb, options.pan);
    // Start somewhere random in the noise, so repeats never sound alike.
    const offset = Math.random() * 2;
    source.start(at, offset);
    source.stop(at + attack + decay + 0.05);
  }

  vibrato(param: AudioParam, vib: { rate: number; depth: number }, from: number, to: number): void {
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = vib.rate;
    const depth = this.ctx.createGain();
    depth.gain.value = vib.depth;
    lfo.connect(depth);
    depth.connect(param);
    lfo.start(from);
    lfo.stop(to + 0.1);
  }

  /** One note of an instrument. */
  note(
    instrument: InstrumentId,
    at: number,
    duration: number,
    midi: number,
    velocity: number,
    out: Outputs,
    reverb: number,
  ): void {
    INSTRUMENTS[instrument](this, at, duration, midiToFrequency(midi), velocity, out, reverb);
  }

  drum(drum: DrumId, at: number, velocity: number, out: Outputs, reverb: number): void {
    DRUMS[drum](this, at, velocity, out, reverb * 0.5);
  }
}

/** Up to `peak` in `attack` seconds, then away to silence over `decay`. */
function pluck(param: AudioParam, at: number, attack: number, decay: number, peak: number): void {
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(Math.max(peak, SILENT * 2), at + attack);
  param.exponentialRampToValueAtTime(SILENT, at + attack + decay);
}

/** Up to `peak`, settling to `sustain` of it while held, then released at `end`. */
function held(
  param: AudioParam,
  at: number,
  end: number,
  shape: { attack: number; peak: number; sustain: number; settle: number; release: number },
): number {
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(shape.peak, at + shape.attack);
  param.setTargetAtTime(shape.peak * shape.sustain, at + shape.attack, shape.settle);
  const release = Math.max(end, at + shape.attack);
  param.setTargetAtTime(0, release, shape.release / 4);
  return release + shape.release * 1.5;
}

type InstrumentVoice = (
  kit: SynthKit,
  at: number,
  duration: number,
  freq: number,
  velocity: number,
  out: Outputs,
  reverb: number,
) => void;

/** Several partials (oscillators at multiples of the note) through one envelope. */
function partials(
  kit: SynthKit,
  at: number,
  stop: number,
  list: readonly { ratio: number; gain: number; type?: OscillatorType; decay?: number }[],
  freq: number,
  into: AudioNode,
): void {
  for (const partial of list) {
    const osc = kit.oscillator(partial.type ?? 'sine', freq * partial.ratio, at);
    const gain = kit.ctx.createGain();
    if (partial.decay !== undefined) pluck(gain.gain, at, 0.003, partial.decay, partial.gain);
    else gain.gain.value = partial.gain;
    osc.connect(gain);
    gain.connect(into);
    osc.start(at);
    osc.stop(stop);
  }
}

const INSTRUMENTS: Readonly<Record<InstrumentId, InstrumentVoice>> = {
  musicbox(kit, at, _d, freq, v, out, reverb) {
    const amp = kit.ctx.createGain();
    pluck(amp.gain, at, 0.002, 1.8, 0.42 * v);
    partials(
      kit,
      at,
      at + 1.9,
      [
        { ratio: 1, gain: 1 },
        { ratio: 4, gain: 0.18, decay: 0.25 },
      ],
      freq,
      amp,
    );
    kit.route(amp, out, reverb);
  },

  bell(kit, at, _d, freq, v, out, reverb) {
    const amp = kit.ctx.createGain();
    pluck(amp.gain, at, 0.002, 2.2, 0.4 * v);
    partials(
      kit,
      at,
      at + 2.3,
      [
        { ratio: 1, gain: 1 },
        { ratio: 2.76, gain: 0.35, decay: 0.8 },
        { ratio: 5.4, gain: 0.14, decay: 0.35 },
      ],
      freq,
      amp,
    );
    kit.route(amp, out, reverb);
  },

  piano(kit, at, duration, freq, v, out, reverb) {
    const amp = kit.ctx.createGain();
    const natural = freq < 260 ? 3 : freq < 520 ? 2.2 : 1.5;
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.32 * v, at + 0.004);
    amp.gain.setTargetAtTime(SILENT, at + 0.004, natural / 4);
    const end = at + Math.max(duration, 0.1);
    amp.gain.setTargetAtTime(0, end, 0.08);
    const filter = kit.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(freq * 6, 7000);
    partials(
      kit,
      at,
      end + 0.5,
      [
        { ratio: 1, gain: 0.55, type: 'triangle' },
        { ratio: 1, gain: 0.5 },
        { ratio: 2, gain: 0.2, decay: 0.9 },
        { ratio: 3, gain: 0.08, decay: 0.4 },
      ],
      freq,
      filter,
    );
    filter.connect(amp);
    kit.route(amp, out, reverb);
  },

  epiano(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const carrier = kit.oscillator('sine', freq, at);
    const modulator = kit.oscillator('sine', freq, at);
    const index = ctx.createGain();
    index.gain.setValueAtTime(freq * 1.6 * v, at);
    index.gain.setTargetAtTime(freq * 0.12, at, 0.22);
    modulator.connect(index);
    index.connect(carrier.frequency);
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.004,
      peak: 0.3 * v,
      sustain: 0.35,
      settle: 0.7,
      release: 0.25,
    });
    carrier.connect(amp);
    kit.route(amp, out, reverb);
    carrier.start(at);
    modulator.start(at);
    carrier.stop(stop);
    modulator.stop(stop);
  },

  pluck(kit, at, _d, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const osc = kit.oscillator('sawtooth', freq, at);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(Math.min(freq * 8, 7000), at);
    filter.frequency.setTargetAtTime(freq * 1.4, at, 0.07);
    const amp = ctx.createGain();
    pluck(amp.gain, at, 0.003, 0.9, 0.22 * v);
    osc.connect(filter);
    filter.connect(amp);
    kit.route(amp, out, reverb);
    osc.start(at);
    osc.stop(at + 1);
  },

  harp(kit, at, _d, freq, v, out, reverb) {
    const amp = kit.ctx.createGain();
    pluck(amp.gain, at, 0.003, 1.6, 0.32 * v);
    partials(
      kit,
      at,
      at + 1.7,
      [
        { ratio: 1, gain: 0.9, type: 'triangle' },
        { ratio: 2, gain: 0.2, decay: 0.5 },
      ],
      freq,
      amp,
    );
    kit.route(amp, out, reverb);
  },

  marimba(kit, at, _d, freq, v, out, reverb) {
    const amp = kit.ctx.createGain();
    pluck(amp.gain, at, 0.002, 0.55, 0.45 * v);
    partials(
      kit,
      at,
      at + 0.6,
      [
        { ratio: 1, gain: 1 },
        { ratio: 4, gain: 0.3, decay: 0.07 },
        { ratio: 10, gain: 0.06, decay: 0.02 },
      ],
      freq,
      amp,
    );
    kit.route(amp, out, reverb);
  },

  vibes(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.32 * v, at + 0.004);
    amp.gain.setTargetAtTime(SILENT, at + 0.004, 0.5);
    const end = at + Math.max(duration, 0.2);
    amp.gain.setTargetAtTime(0, end + 0.2, 0.1);
    const tremolo = ctx.createGain();
    tremolo.gain.value = 0.8;
    kit.vibrato(tremolo.gain, { rate: 5.5, depth: 0.2 }, at, end + 0.8);
    partials(
      kit,
      at,
      end + 0.8,
      [
        { ratio: 1, gain: 1 },
        { ratio: 4, gain: 0.08, decay: 0.3 },
      ],
      freq,
      tremolo,
    );
    tremolo.connect(amp);
    kit.route(amp, out, reverb);
  },

  flute(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const osc = kit.oscillator('sine', freq, at);
    kit.vibrato(osc.frequency, { rate: 5, depth: freq * 0.006 }, at, at + duration + 0.3);
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.06,
      peak: 0.3 * v,
      sustain: 0.8,
      settle: 0.3,
      release: 0.15,
    });
    osc.connect(amp);
    kit.route(amp, out, reverb);
    osc.start(at);
    osc.stop(stop);
    // A little breath.
    kit.noiseBurst({
      at,
      color: 'pink',
      filter: { type: 'bandpass', freq: freq * 2, q: 1.5 },
      attack: 0.03,
      decay: 0.12,
      peak: 0.05 * v,
      out,
      reverb,
    });
  },

  lead(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const osc = kit.oscillator('pulse', freq, at);
    kit.vibrato(osc.frequency, { rate: 5.5, depth: freq * 0.004 }, at, at + duration + 0.2);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2800;
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.01,
      peak: 0.2 * v,
      sustain: 0.65,
      settle: 0.15,
      release: 0.08,
    });
    osc.connect(filter);
    filter.connect(amp);
    kit.route(amp, out, reverb);
    osc.start(at);
    osc.stop(stop);
  },

  brass(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const osc = kit.oscillator('sawtooth', freq, at);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 1.2, at);
    filter.frequency.linearRampToValueAtTime(freq * 5, at + 0.06);
    filter.frequency.setTargetAtTime(freq * 3, at + 0.06, 0.1);
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.03,
      peak: 0.2 * v,
      sustain: 0.8,
      settle: 0.2,
      release: 0.1,
    });
    osc.connect(filter);
    filter.connect(amp);
    kit.route(amp, out, reverb);
    osc.start(at);
    osc.stop(stop);
  },

  pad(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1300;
    filter.Q.value = 0.5;
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.6,
      peak: 0.12 * v,
      sustain: 1,
      settle: 1,
      release: 1.2,
    });
    for (const [type, ratio, detune, gain] of [
      ['sawtooth', 1, -7, 0.5],
      ['sawtooth', 1, 7, 0.5],
      ['triangle', 0.5, 0, 0.4],
    ] as const) {
      const osc = kit.oscillator(type, freq * ratio, at);
      osc.detune.value = detune;
      const level = ctx.createGain();
      level.gain.value = gain;
      osc.connect(level);
      level.connect(filter);
      osc.start(at);
      osc.stop(stop);
    }
    filter.connect(amp);
    kit.route(amp, out, reverb);
  },

  strings(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.3,
      peak: 0.11 * v,
      sustain: 1,
      settle: 1,
      release: 0.7,
    });
    for (const detune of [-9, 0, 9]) {
      const osc = kit.oscillator('sawtooth', freq, at);
      osc.detune.value = detune;
      kit.vibrato(osc.frequency, { rate: 5.2, depth: freq * 0.004 }, at, stop);
      osc.connect(filter);
      osc.start(at);
      osc.stop(stop);
    }
    filter.connect(amp);
    kit.route(amp, out, reverb);
  },

  bass(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const amp = ctx.createGain();
    const stop = held(amp.gain, at, at + duration, {
      attack: 0.008,
      peak: 0.42 * v,
      sustain: 0.7,
      settle: 0.15,
      release: 0.07,
    });
    partials(
      kit,
      at,
      stop,
      [
        { ratio: 1, gain: 0.6, type: 'triangle' },
        { ratio: 1, gain: 0.5 },
      ],
      freq,
      filter,
    );
    filter.connect(amp);
    kit.route(amp, out, reverb * 0.3);
  },

  upright(kit, at, duration, freq, v, out, reverb) {
    const ctx = kit.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(0.5 * v, at + 0.006);
    amp.gain.setTargetAtTime(SILENT, at + 0.006, 0.3);
    const end = at + Math.max(duration, 0.1);
    amp.gain.setTargetAtTime(0, end, 0.04);
    partials(
      kit,
      at,
      end + 0.3,
      [
        { ratio: 1, gain: 0.8 },
        { ratio: 2, gain: 0.12, type: 'triangle', decay: 0.2 },
      ],
      freq,
      filter,
    );
    filter.connect(amp);
    kit.route(amp, out, reverb * 0.3);
  },
};

type DrumVoice = (kit: SynthKit, at: number, v: number, out: Outputs, reverb: number) => void;

const DRUMS: Readonly<Record<DrumId, DrumVoice>> = {
  kick(kit, at, v, out, reverb) {
    kit.tone({
      at,
      freq: 150,
      glideTo: 45,
      glideTime: 0.12,
      decay: 0.35,
      peak: 0.8 * v,
      out,
      reverb,
    });
  },
  snare(kit, at, v, out, reverb) {
    kit.noiseBurst({
      at,
      filter: { type: 'bandpass', freq: 1800, q: 0.7 },
      decay: 0.16,
      peak: 0.32 * v,
      out,
      reverb,
    });
    kit.tone({ at, freq: 185, type: 'triangle', decay: 0.07, peak: 0.22 * v, out, reverb });
  },
  brush(kit, at, v, out, reverb) {
    kit.noiseBurst({
      at,
      color: 'pink',
      filter: { type: 'bandpass', freq: 2600, q: 0.5 },
      attack: 0.03,
      decay: 0.22,
      peak: 0.3 * v,
      out,
      reverb,
    });
  },
  hat(kit, at, v, out, reverb) {
    kit.noiseBurst({
      at,
      filter: { type: 'highpass', freq: 7500 },
      decay: 0.04,
      peak: 0.16 * v,
      out,
      reverb,
    });
  },
  shaker(kit, at, v, out, reverb) {
    kit.noiseBurst({
      at,
      filter: { type: 'bandpass', freq: 6000, q: 1.2 },
      attack: 0.008,
      decay: 0.06,
      peak: 0.16 * v,
      out,
      reverb,
    });
  },
  rim(kit, at, v, out, reverb) {
    kit.tone({ at, freq: 1650, decay: 0.025, peak: 0.18 * v, out, reverb });
    kit.noiseBurst({
      at,
      filter: { type: 'bandpass', freq: 3000, q: 1 },
      decay: 0.02,
      peak: 0.1 * v,
      out,
      reverb,
    });
  },
};

export const MUSIC_LOOKAHEAD = 0.3;
