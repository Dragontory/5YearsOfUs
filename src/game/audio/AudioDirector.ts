import type { Settings } from '../save/settings';
import { VOLUME_STEPS } from '../save/settings';
import {
  AMBIENCES,
  playAmbientSound,
  startBed,
  type AmbienceLayer,
  type AmbientEvent,
} from './ambiences';
import { arrange, type Arrangement } from './arrange';
import type { AmbienceId, MusicId, SoundId } from './catalog';
import type { AudioManifest, AudioSource } from './manifest';
import { SONGS, type DrumId, type InstrumentId } from './songs';
import { playRecipe, type SoundOptions } from './sounds';
import { MUSIC_LOOKAHEAD, SynthKit, type Outputs } from './synth';

/** How loud a volume setting (0–10) is: by its square, which sounds even to the ear. */
export function volumeGain(step: number): number {
  const clamped = Math.max(0, Math.min(VOLUME_STEPS, step));
  return (clamped / VOLUME_STEPS) ** 2;
}

/**
 * The music and ambience levels, measured against the sounds (dev/audio.html, "Check
 * levels"): the music a little under the big moments, the ambience well under both.
 */
export const MUSIC_LEVEL = 1.4;
export const AMBIENCE_LEVEL = 2.2;
const TICK_MS = 50;
/** The shortest time between two of the same sound (s), so none piles up. */
const MIN_GAP: Partial<Record<SoundId, number>> = {
  talk: 0.05,
  'talk-her': 0.05,
  'talk-him': 0.05,
  lights: 0.07,
  'menu-move': 0.03,
  'step-star': 0.12,
};
const DEFAULT_GAP = 0.025;

export type AudioState = 'locked' | 'running' | 'suspended' | 'unavailable';

interface SynthMusic {
  readonly kind: 'synth';
  readonly id: MusicId;
  readonly arrangement: Arrangement;
  readonly gain: GainNode;
  readonly wet: GainNode;
  readonly start: number;
  cursor: number;
  loop: number;
}

interface FileMusic {
  readonly kind: 'file';
  readonly id: MusicId;
  readonly gain: GainNode;
  source: AudioBufferSourceNode | null;
}

interface SilentMusic {
  readonly kind: 'silent';
  readonly id: MusicId;
}

type MusicTrack = SynthMusic | FileMusic | SilentMusic;

interface AmbienceTrack {
  readonly id: AmbienceId;
  readonly night: boolean;
  readonly gain: GainNode;
  readonly stops: (() => void)[];
  readonly events: { readonly spec: AmbientEvent; next: number }[];
}

interface Graph {
  readonly master: GainNode;
  readonly music: GainNode;
  readonly musicReverb: AudioNode;
  readonly sound: GainNode;
  readonly soundReverb: AudioNode;
  readonly ambience: GainNode;
}

export interface AudioDirectorOptions {
  readonly manifest: AudioManifest;
  readonly settings: () => Settings;
  /** Calls back after any settings change; returns an unsubscribe function. */
  readonly onSettingsChange: (listener: () => void) => () => void;
  /** Prefix for recording paths (the site's root; "" for relative paths). */
  readonly baseUrl?: string;
}

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

/**
 * Plays the game's music, ambience and sounds. Nothing starts until she first presses
 * a key or taps (browsers allow sound only after that); until then it remembers what
 * should play. Volumes follow the settings, the sound stops while the tab is hidden, and
 * any recording that fails to load falls back to the built-in sound.
 */
export class AudioDirector {
  private readonly options: AudioDirectorOptions;
  private ctx: AudioContext | null = null;
  private kit: SynthKit | null = null;
  private graph: Graph | null = null;
  private unavailable = false;
  private wantedMusic: MusicId | null = null;
  private wantedAmbience: AmbienceId | null = null;
  private night = false;
  private music: MusicTrack | null = null;
  private readonly fading: { track: MusicTrack; until: number }[] = [];
  private ambience: AmbienceTrack | null = null;
  private duck = 1;
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly lastPlayed = new Map<SoundId, number>();
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly loaded = new Map<string, AudioBuffer>();
  private readonly arrangements = new Map<MusicId, Arrangement>();
  private readonly unsubscribe: () => void;

  constructor(options: AudioDirectorOptions) {
    this.options = options;
    this.unsubscribe = options.onSettingsChange(() => this.applyVolumes());
    window.addEventListener('pointerdown', this.unlock, true);
    window.addEventListener('keydown', this.unlock, true);
    window.addEventListener('touchend', this.unlock, true);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  get state(): AudioState {
    if (this.unavailable) return 'unavailable';
    if (!this.ctx) return 'locked';
    return this.ctx.state === 'running' ? 'running' : 'suspended';
  }

  /** The piece playing now (or wanted, before sound is allowed). */
  get currentMusic(): MusicId | null {
    return this.wantedMusic;
  }

  get currentAmbience(): AmbienceId | null {
    return this.wantedAmbience;
  }

  get isNight(): boolean {
    return this.night;
  }

  /** Changes the music, fading between pieces; null fades it out. */
  playMusic(id: MusicId | null, fadeSeconds = 1.2): void {
    if (id === this.wantedMusic) return;
    this.wantedMusic = id;
    if (this.ctx) this.startMusic(id, fadeSeconds);
  }

  /** Changes the place's ambience (and whether it's night there). */
  setAmbience(id: AmbienceId | null, night = this.night): void {
    if (id === this.wantedAmbience && night === this.night) return;
    const recipe = id ? AMBIENCES[id] : undefined;
    const recorded = id ? this.options.manifest.ambience[id].kind !== 'built-in' : false;
    // Only a change of place, or of day and night where that sounds different, restarts it.
    const sameSound = id === this.wantedAmbience && (!recipe?.night || recorded);
    this.wantedAmbience = id;
    this.night = night;
    if (this.ctx && !sameSound) this.startAmbience();
  }

  setNight(night: boolean): void {
    this.setAmbience(this.wantedAmbience, night);
  }

  /** Lowers the music (1: as set; 0.3: a little under) for a moment like the fireworks. */
  duckMusic(level: number): void {
    this.duck = Math.max(0, Math.min(1, level));
    this.applyVolumes(0.6);
  }

  play(id: SoundId, options: SoundOptions = {}): void {
    const ctx = this.ctx;
    const kit = this.kit;
    const graph = this.graph;
    if (!ctx || !kit || !graph || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const last = this.lastPlayed.get(id);
    if (last !== undefined && now - last < (MIN_GAP[id] ?? DEFAULT_GAP)) return;
    this.lastPlayed.set(id, now);
    const out: Outputs = { dry: graph.sound, wet: graph.soundReverb };
    const source = this.options.manifest.sounds[id];
    if (source.kind === 'none') return;
    if (source.kind === 'file') {
      const buffer = this.loaded.get(source.path);
      if (buffer) {
        this.playBuffer(buffer, out.dry, source.volume * (options.volume ?? 1), options);
        return;
      }
      void this.load(source.path);
    }
    playRecipe(id, kit, now + 0.01, out, options);
  }

  destroy(): void {
    this.unsubscribe();
    window.removeEventListener('pointerdown', this.unlock, true);
    window.removeEventListener('keydown', this.unlock, true);
    window.removeEventListener('touchend', this.unlock, true);
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }

  private readonly unlock = (): void => {
    if (this.unavailable) return;
    if (!this.ctx) {
      if (!this.create()) return;
    }
    const ctx = this.ctx;
    if (ctx && ctx.state !== 'running' && document.visibilityState === 'visible') {
      void ctx.resume().catch(() => undefined);
    }
  };

  private create(): boolean {
    const scope = window as unknown as {
      AudioContext?: AudioContextConstructor;
      webkitAudioContext?: AudioContextConstructor;
    };
    const Context = scope.AudioContext ?? scope.webkitAudioContext;
    if (!Context) {
      this.unavailable = true;
      return false;
    }
    try {
      const ctx = new Context({ latencyHint: 'interactive' });
      const kit = new SynthKit(ctx);
      // A limiter last of all, so music, ambience and sounds together never clip.
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.25;
      limiter.connect(ctx.destination);
      const master = ctx.createGain();
      master.connect(limiter);
      const music = ctx.createGain();
      music.connect(master);
      const sound = ctx.createGain();
      sound.connect(master);
      const ambience = ctx.createGain();
      ambience.connect(sound);
      const musicReverb = kit.createReverb();
      musicReverb.connect(music);
      const soundReverb = kit.createReverb(1.8);
      soundReverb.connect(sound);
      this.ctx = ctx;
      this.kit = kit;
      this.graph = { master, music, musicReverb, sound, soundReverb, ambience };
    } catch (error) {
      console.warn('[audio] Sound is not available in this browser:', error);
      this.unavailable = true;
      return false;
    }
    this.applyVolumes(0);
    this.timer = setInterval(this.tick, TICK_MS);
    this.startMusic(this.wantedMusic, 1.5);
    this.startAmbience();
    this.preloadRecordings();
    return true;
  }

  private applyVolumes(seconds = 0.08): void {
    const ctx = this.ctx;
    const graph = this.graph;
    if (!ctx || !graph) return;
    const settings = this.options.settings();
    const set = (node: GainNode, value: number): void => {
      if (seconds <= 0) node.gain.setValueAtTime(value, ctx.currentTime);
      else node.gain.setTargetAtTime(value, ctx.currentTime, seconds / 3);
    };
    set(graph.master, settings.muted ? 0 : 1);
    set(graph.music, volumeGain(settings.musicVolume) * MUSIC_LEVEL * this.duck);
    set(graph.sound, volumeGain(settings.soundVolume));
    set(graph.ambience, AMBIENCE_LEVEL);
  }

  private readonly onVisibility = (): void => {
    const ctx = this.ctx;
    if (!ctx) return;
    if (document.visibilityState === 'hidden') void ctx.suspend().catch(() => undefined);
    else void ctx.resume().catch(() => undefined);
  };

  private readonly tick = (): void => {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const horizon = now + MUSIC_LOOKAHEAD;
    if (this.music?.kind === 'synth') this.schedule(this.music, now, horizon);
    for (let i = this.fading.length - 1; i >= 0; i--) {
      const fading = this.fading[i]!;
      if (now > fading.until) {
        this.stopTrack(fading.track);
        this.fading.splice(i, 1);
      } else if (fading.track.kind === 'synth') {
        this.schedule(fading.track, now, Math.min(horizon, fading.until));
      }
    }
    this.scheduleAmbience(now, horizon);
  };

  private schedule(track: SynthMusic, now: number, horizon: number): void {
    const kit = this.kit;
    const graph = this.graph;
    const { events, beats, secondsPerBeat } = track.arrangement;
    if (!kit || !graph || events.length === 0) return;
    const loopSeconds = beats * secondsPerBeat;
    const out: Outputs = { dry: track.gain, wet: track.wet };
    for (let guard = 0; guard < 512; guard++) {
      const event = events[track.cursor];
      if (!event) {
        track.cursor = 0;
        track.loop++;
        continue;
      }
      const when = track.start + track.loop * loopSeconds + event.time * secondsPerBeat;
      if (when > horizon) break;
      track.cursor++;
      // Notes whose moment has passed (after a pause) are skipped, not crammed in.
      if (when < now - 0.02) continue;
      if (event.drum) {
        kit.drum(event.sound as DrumId, when, event.velocity, out, event.reverb);
      } else {
        kit.note(
          event.sound as InstrumentId,
          when,
          event.duration * secondsPerBeat,
          event.midi,
          event.velocity,
          out,
          event.reverb,
        );
      }
    }
  }

  private arrangement(id: MusicId): Arrangement {
    let arranged = this.arrangements.get(id);
    if (!arranged) {
      arranged = arrange(SONGS[id]);
      this.arrangements.set(id, arranged);
    }
    return arranged;
  }

  private startMusic(id: MusicId | null, fadeSeconds: number): void {
    const ctx = this.ctx;
    const graph = this.graph;
    if (!ctx || !graph) return;
    const now = ctx.currentTime;
    const old = this.music;
    if (old) {
      this.fadeTrack(old, now, fadeSeconds);
      this.fading.push({ track: old, until: now + fadeSeconds + 0.1 });
    }
    this.music = null;
    if (id === null) return;
    const source: AudioSource = this.options.manifest.music[id];
    if (source.kind === 'none') {
      this.music = { kind: 'silent', id };
      return;
    }
    if (source.kind === 'file') {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(graph.music);
      const track: FileMusic = { kind: 'file', id, gain, source: null };
      this.music = track;
      void this.load(source.path).then((buffer) => {
        if (this.music !== track || !this.ctx) {
          gain.disconnect();
          return;
        }
        if (!buffer) {
          gain.disconnect();
          this.music = this.synthTrack(id, fadeSeconds);
          return;
        }
        const node = this.ctx.createBufferSource();
        node.buffer = buffer;
        node.loop = true;
        node.connect(gain);
        node.start();
        track.source = node;
        const at = this.ctx.currentTime;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(source.volume, at + fadeSeconds);
      });
      return;
    }
    this.music = this.synthTrack(id, fadeSeconds);
  }

  private synthTrack(id: MusicId, fadeSeconds: number): SynthMusic | SilentMusic {
    const ctx = this.ctx!;
    const graph = this.graph!;
    let arrangement: Arrangement;
    try {
      arrangement = this.arrangement(id);
    } catch (error) {
      console.warn(`[audio] The music "${id}" couldn't be arranged:`, error);
      return { kind: 'silent', id };
    }
    const level = SONGS[id].volume ?? 1;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + fadeSeconds);
    gain.connect(graph.music);
    const wet = ctx.createGain();
    wet.gain.setValueAtTime(0, now);
    wet.gain.linearRampToValueAtTime(level, now + fadeSeconds);
    wet.connect(graph.musicReverb);
    return { kind: 'synth', id, arrangement, gain, wet, start: now + 0.12, cursor: 0, loop: 0 };
  }

  private fadeTrack(track: MusicTrack, now: number, seconds: number): void {
    if (track.kind === 'silent') return;
    const gains = track.kind === 'synth' ? [track.gain, track.wet] : [track.gain];
    for (const gain of gains) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + seconds);
    }
  }

  private stopTrack(track: MusicTrack): void {
    if (track.kind === 'silent') return;
    if (track.kind === 'file') {
      try {
        track.source?.stop();
      } catch {
        // Not started.
      }
      track.gain.disconnect();
      return;
    }
    // Notes already scheduled ring out into silence; drop the nodes a little later.
    const { gain, wet } = track;
    setTimeout(() => {
      gain.disconnect();
      wet.disconnect();
    }, 3000);
  }

  private startAmbience(): void {
    const ctx = this.ctx;
    const kit = this.kit;
    const graph = this.graph;
    if (!ctx || !kit || !graph) return;
    const now = ctx.currentTime;
    const old = this.ambience;
    if (old) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + 1.5);
      setTimeout(() => {
        for (const stop of old.stops) stop();
        old.gain.disconnect();
      }, 1700);
    }
    this.ambience = null;
    const id = this.wantedAmbience;
    if (id === null) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 2);
    gain.connect(graph.ambience);
    const track: AmbienceTrack = { id, night: this.night, gain, stops: [], events: [] };
    this.ambience = track;
    const source = this.options.manifest.ambience[id];
    if (source.kind === 'none') return;
    if (source.kind === 'file') {
      void this.load(source.path).then((buffer) => {
        if (this.ambience !== track || !this.ctx) return;
        if (buffer) {
          const node = this.ctx.createBufferSource();
          node.buffer = buffer;
          node.loop = true;
          const level = this.ctx.createGain();
          level.gain.value = source.volume;
          node.connect(level);
          level.connect(gain);
          node.start();
          track.stops.push(() => {
            try {
              node.stop();
            } catch {
              // Not started.
            }
          });
        } else {
          this.buildAmbience(track);
        }
      });
      return;
    }
    this.buildAmbience(track);
  }

  private buildAmbience(track: AmbienceTrack): void {
    const ctx = this.ctx;
    const kit = this.kit;
    if (!ctx || !kit) return;
    const recipe = AMBIENCES[track.id];
    const layer: AmbienceLayer = track.night && recipe.night ? recipe.night : recipe;
    const now = ctx.currentTime;
    for (const bed of layer.beds) track.stops.push(startBed(kit, bed, track.gain, now));
    for (const spec of layer.events) {
      track.events.push({ spec, next: now + 0.5 + Math.random() * spec.every[1] });
    }
  }

  private scheduleAmbience(now: number, horizon: number): void {
    const track = this.ambience;
    const kit = this.kit;
    const graph = this.graph;
    if (!track || !kit || !graph) return;
    const out: Outputs = { dry: track.gain, wet: graph.soundReverb };
    for (const event of track.events) {
      if (event.next > horizon) continue;
      playAmbientSound(kit, event.spec.sound, Math.max(event.next, now), out, event.spec.gain);
      const [min, max] = event.spec.every;
      event.next = Math.max(event.next, now) + min + Math.random() * (max - min);
    }
  }

  private playBuffer(
    buffer: AudioBuffer,
    into: AudioNode,
    volume: number,
    options: SoundOptions,
  ): void {
    const ctx = this.ctx!;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = options.pitch ?? 1;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    node.connect(gain);
    let last: AudioNode = gain;
    if (options.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = options.pan;
      gain.connect(panner);
      last = panner;
    }
    last.connect(into);
    node.start();
  }

  /** Loads a recording once; resolves null (and says so once) if it can't be played. */
  private load(path: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(path);
    if (cached) return cached;
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve(null);
    const url = `${this.options.baseUrl ?? ''}${path}`;
    const promise = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
        return response.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        this.loaded.set(path, buffer);
        return buffer;
      })
      .catch((error: unknown) => {
        console.warn(
          `[audio] Couldn't play "${path}" (the built-in sound is used instead):`,
          error,
        );
        return null;
      });
    this.buffers.set(path, promise);
    return promise;
  }

  private preloadRecordings(): void {
    for (const source of Object.values(this.options.manifest.sounds)) {
      if (source.kind === 'file') void this.load(source.path);
    }
  }
}
