/**
 * Dev-only sound board (served at /dev/audio.html by `npm run dev`): plays every piece of
 * music, ambience and sound through the game's AudioDirector, and renders the built-in
 * ones offline to measure how loud they are.
 */
import { AMBIENCES, playAmbientSound, startBed } from '../game/audio/ambiences';
import { arrange } from '../game/audio/arrange';
import {
  AMBIENCE_LEVEL,
  AudioDirector,
  MUSIC_LEVEL,
  volumeGain,
} from '../game/audio/AudioDirector';
import {
  AMBIENCE_DESCRIPTIONS,
  AMBIENCE_IDS,
  MUSIC_DESCRIPTIONS,
  MUSIC_IDS,
  SOUND_DESCRIPTIONS,
  SOUND_IDS,
  type AmbienceId,
  type MusicId,
  type SoundId,
} from '../game/audio/catalog';
import { AUDIO_MANIFEST_FILE, parseAudioManifest } from '../game/audio/manifest';
import { SONGS, type DrumId, type InstrumentId } from '../game/audio/songs';
import { playRecipe } from '../game/audio/sounds';
import { SynthKit, type Outputs } from '../game/audio/synth';
import { IssueList, type ContentIssue } from '../game/content/issues';
import { DEFAULT_SETTINGS, type Settings } from '../game/save/settings';

const element = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

let settings: Settings = DEFAULT_SETTINGS;
const listeners = new Set<() => void>();

async function loadManifest(): Promise<ReturnType<typeof parseAudioManifest>> {
  const issues: ContentIssue[] = [];
  const response = await fetch(`/${AUDIO_MANIFEST_FILE}`).catch(() => undefined);
  const json: unknown = response?.ok ? await response.json() : undefined;
  const manifest = parseAudioManifest(json, new IssueList(AUDIO_MANIFEST_FILE, issues));
  if (issues.length > 0) console.warn('[audio] Problems in audio.json:', issues);
  return manifest;
}

const director = new AudioDirector({
  manifest: await loadManifest(),
  settings: () => settings,
  onSettingsChange: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  baseUrl: '/',
});

function setSettings(change: Partial<Settings>): void {
  settings = { ...settings, ...change };
  for (const listener of listeners) listener();
}

function button(label: string, title: string, onClick: (b: HTMLButtonElement) => void) {
  const b = document.createElement('button');
  b.textContent = label;
  b.title = title;
  b.addEventListener('click', () => onClick(b));
  return b;
}

function markPlaying(group: HTMLElement, playing: HTMLButtonElement | null): void {
  for (const b of group.querySelectorAll('button')) b.classList.toggle('is-playing', b === playing);
}

const musicGroup = element('music');
for (const id of MUSIC_IDS) {
  musicGroup.append(
    button(id, MUSIC_DESCRIPTIONS[id], (b) => {
      director.playMusic(id);
      markPlaying(musicGroup, b);
    }),
  );
}
const ambienceGroup = element('ambience');
for (const id of AMBIENCE_IDS) {
  ambienceGroup.append(
    button(id, AMBIENCE_DESCRIPTIONS[id], (b) => {
      director.setAmbience(id, element<HTMLInputElement>('night').checked);
      markPlaying(ambienceGroup, b);
    }),
  );
}
const soundGroup = element('sounds');
for (const id of SOUND_IDS) {
  soundGroup.append(button(id, SOUND_DESCRIPTIONS[id], () => director.play(id)));
}
element('night').addEventListener('change', (event) => {
  director.setNight((event.target as HTMLInputElement).checked);
});
element('stop').addEventListener('click', () => {
  director.playMusic(null);
  director.setAmbience(null);
  markPlaying(musicGroup, null);
  markPlaying(ambienceGroup, null);
});
element('music-volume').addEventListener('input', (event) => {
  setSettings({ musicVolume: Number((event.target as HTMLInputElement).value) });
});
element('sound-volume').addEventListener('input', (event) => {
  setSettings({ soundVolume: Number((event.target as HTMLInputElement).value) });
});
setInterval(() => {
  element('status').textContent = `sound: ${director.state}`;
}, 300);

interface Level {
  readonly peak: number;
  readonly rms: number;
}

const decibels = (value: number): string =>
  value <= 0 ? '-inf' : `${(20 * Math.log10(value)).toFixed(1)} dB`;

function measure(buffer: AudioBuffer): Level {
  let peak = 0;
  let sum = 0;
  let count = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (const sample of data) {
      const size = Math.abs(sample);
      if (size > peak) peak = size;
      sum += sample * sample;
      count++;
    }
  }
  return { peak, rms: Math.sqrt(sum / Math.max(1, count)) };
}

/** Renders a song offline at full music volume, as the game would play it. */
async function renderSong(id: MusicId, seconds: number): Promise<Level> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
  const kit = new SynthKit(ctx);
  const music = ctx.createGain();
  music.gain.value = volumeGain(10) * MUSIC_LEVEL * (SONGS[id].volume ?? 1);
  music.connect(ctx.destination);
  const reverb = kit.createReverb();
  reverb.connect(music);
  const out: Outputs = { dry: music, wet: reverb };
  const { events, beats, secondsPerBeat } = arrange(SONGS[id]);
  for (let loop = 0; loop * beats * secondsPerBeat < seconds; loop++) {
    for (const event of events) {
      const at = (loop * beats + event.time) * secondsPerBeat + 0.05;
      if (at >= seconds) break;
      if (event.drum) kit.drum(event.sound as DrumId, at, event.velocity, out, event.reverb);
      else {
        kit.note(
          event.sound as InstrumentId,
          at,
          event.duration * secondsPerBeat,
          event.midi,
          event.velocity,
          out,
          event.reverb,
        );
      }
    }
  }
  return measure(await ctx.startRendering());
}

async function renderAmbience(id: AmbienceId, night: boolean, seconds: number): Promise<Level> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
  const kit = new SynthKit(ctx);
  const gain = ctx.createGain();
  gain.gain.value = AMBIENCE_LEVEL;
  gain.connect(ctx.destination);
  const reverb = kit.createReverb(1.8);
  reverb.connect(gain);
  const recipe = AMBIENCES[id];
  const layer = night && recipe.night ? recipe.night : recipe;
  for (const bed of layer.beds) startBed(kit, bed, gain, 0);
  for (const spec of layer.events) {
    for (let at = 0.3; at < seconds; at += (spec.every[0] + spec.every[1]) / 2) {
      playAmbientSound(kit, spec.sound, at, { dry: gain, wet: reverb }, spec.gain);
    }
  }
  return measure(await ctx.startRendering());
}

async function renderSound(id: SoundId): Promise<Level> {
  const ctx = new OfflineAudioContext(2, 44100 * 3, 44100);
  const kit = new SynthKit(ctx);
  const reverb = kit.createReverb(1.8);
  reverb.connect(ctx.destination);
  playRecipe(id, kit, 0.02, { dry: ctx.destination, wet: reverb });
  return measure(await ctx.startRendering());
}

async function checkLevels(): Promise<string> {
  const lines: string[] = [];
  for (const id of MUSIC_IDS) {
    const level = await renderSong(id, 24);
    lines.push(`music ${id}: peak ${decibels(level.peak)}, rms ${decibels(level.rms)}`);
  }
  for (const id of AMBIENCE_IDS) {
    for (const night of AMBIENCES[id].night ? [false, true] : [false]) {
      const level = await renderAmbience(id, night, 16);
      lines.push(
        `ambience ${id}${night ? ' (night)' : ''}: peak ${decibels(level.peak)}, rms ${decibels(level.rms)}`,
      );
    }
  }
  for (const id of SOUND_IDS) {
    const level = await renderSound(id);
    lines.push(`sound ${id}: peak ${decibels(level.peak)}`);
  }
  return lines.join('\n');
}

element('check').addEventListener('click', () => {
  element('levels').textContent = 'Rendering…';
  void checkLevels().then((text) => {
    element('levels').textContent = text;
  });
});

// For automated checks from the browser console.
Object.assign(window, {
  __audio: { director, renderSong, renderAmbience, renderSound, checkLevels },
});
