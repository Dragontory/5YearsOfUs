import { describe, expect, it } from 'vitest';
import { AMBIENCES } from '../src/game/audio/ambiences';
import { arrange, drumHits, voiceChord } from '../src/game/audio/arrange';
import { volumeGain } from '../src/game/audio/AudioDirector';
import {
  AMBIENCE_IDS,
  MUSIC_IDS,
  SOUND_IDS,
  ambienceFor,
  musicFor,
} from '../src/game/audio/catalog';
import { BUILT_IN_AUDIO, parseAudioManifest } from '../src/game/audio/manifest';
import {
  chordPitchClasses,
  noteToMidi,
  parseChord,
  parseChordLine,
  parseGrid,
} from '../src/game/audio/notation';
import { SONGS, STEPS_PER_BEAT } from '../src/game/audio/songs';
import { SOUND_RECIPES } from '../src/game/audio/sounds';
import { SURFACES, hasSurface, stepSound, surfaceOf } from '../src/game/audio/surfaces';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { LOCATIONS } from '../src/game/content/locations';
import { TILESETS, type TilesetSpec } from '../src/game/maps/tilesets';
import { validateContent } from '../src/game/content/validateContent';
import { publicSource, withChanges } from './support/publicContent';

function issuesFor(): { list: IssueList; sink: ContentIssue[] } {
  const sink: ContentIssue[] = [];
  return { list: new IssueList('assets/audio/audio.json', sink), sink };
}

describe('reading music', () => {
  it('reads note names', () => {
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('F#5')).toBe(78);
    expect(noteToMidi('Bb3')).toBe(58);
    expect(noteToMidi('H4')).toBeUndefined();
    expect(noteToMidi('C')).toBeUndefined();
  });

  it('reads chord symbols, slash chords included', () => {
    const am7 = parseChord('Am7');
    expect(am7 && chordPitchClasses(am7).sort((a, b) => a - b)).toEqual([0, 4, 7, 9]);
    const gOverB = parseChord('G/B');
    expect(gOverB?.root).toBe(7);
    expect(gOverB?.bass).toBe(11);
    expect(parseChord('Bbmaj7')?.root).toBe(10);
    expect(parseChord('C#m')?.intervals).toEqual([0, 3, 7]);
    expect(parseChord('Cwhatever')).toBeUndefined();
    expect(parseChordLine('C | | G').ok).toBe(false);
  });

  it('reads a melody grid, with held notes and rests, and checks every bar is whole', () => {
    const grid = parseGrid('C5 - - . | E5 . G5 -', 4);
    expect(grid.ok).toBe(true);
    if (!grid.ok) return;
    expect(grid.bars).toBe(2);
    expect(grid.notes).toEqual([
      { step: 0, steps: 3, midi: 72 },
      { step: 4, steps: 1, midi: 76 },
      { step: 6, steps: 2, midi: 79 },
    ]);
    const short = parseGrid('C5 - - | E5 . G5 -', 4);
    expect(short.ok).toBe(false);
    expect(parseGrid('C5 - X5 .', 4).ok).toBe(false);
  });
});

describe('the songs', () => {
  it('has a song for every piece of music, and each one arranges', () => {
    for (const id of MUSIC_IDS) {
      expect(SONGS[id], id).toBeDefined();
      expect(() => arrange(SONGS[id]), id).not.toThrow();
    }
  });

  it('loops every 30 seconds to three minutes, with its notes in order and in range', () => {
    for (const id of MUSIC_IDS) {
      const { events, beats, secondsPerBeat } = arrange(SONGS[id]);
      const seconds = beats * secondsPerBeat;
      expect(seconds, id).toBeGreaterThan(30);
      expect(seconds, id).toBeLessThan(180);
      expect(events.length, id).toBeGreaterThan(50);
      for (let i = 1; i < events.length; i++) {
        expect(events[i]!.time).toBeGreaterThanOrEqual(events[i - 1]!.time);
      }
      for (const event of events) {
        expect(event.time, id).toBeGreaterThanOrEqual(0);
        expect(event.time, id).toBeLessThan(beats + 0.5);
        expect(event.velocity, id).toBeGreaterThan(0);
        expect(event.velocity, id).toBeLessThanOrEqual(1);
        if (!event.drum) {
          expect(event.midi, `${id} note`).toBeGreaterThanOrEqual(28);
          expect(event.midi, `${id} note`).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('puts a chord note (or its ninth) under every strong beat of every melody', () => {
    const clashes: string[] = [];
    for (const id of MUSIC_IDS) {
      const song = SONGS[id];
      const stepsPerBar = song.beatsPerBar * STEPS_PER_BEAT;
      for (const [name, section] of Object.entries(song.sections)) {
        if (!section.melody) continue;
        const grid = parseGrid(section.melody, stepsPerBar);
        const chords = parseChordLine(section.chords);
        if (!grid.ok || !chords.ok) throw new Error(`${id} ${name} doesn't read`);
        for (const note of grid.notes) {
          const bar = Math.floor(note.step / stepsPerBar);
          const inBar = note.step % stepsPerBar;
          const barChords = chords.bars[bar]!;
          const share = stepsPerBar / barChords.length;
          // Strong beats: the bar's first step, and where a second chord begins.
          if (inBar % share !== 0) continue;
          const chord = barChords[inBar / share]!;
          const allowed = new Set([...chordPitchClasses(chord), (chord.root + 2) % 12]);
          if (!allowed.has(note.midi % 12)) {
            clashes.push(`${id} ${name} bar ${bar + 1}: note ${note.midi} over ${chord.symbol}`);
          }
        }
      }
    }
    expect(clashes).toEqual([]);
  });

  it('voices chords just above their register, moving as little as it can', () => {
    const c = parseChord('C')!;
    const f = parseChord('F')!;
    const first = voiceChord(c, 55);
    expect(Math.min(...first)).toBeGreaterThanOrEqual(55);
    expect(Math.max(...first)).toBeLessThan(55 + 14);
    const next = voiceChord(f, 55, first);
    const centre = (notes: number[]): number => notes.reduce((a, b) => a + b, 0) / notes.length;
    expect(Math.abs(centre(next) - centre(first))).toBeLessThan(4);
  });

  it('keeps drum patterns inside their bar', () => {
    for (const pattern of ['soft-pop', 'brush', 'march', 'bossa', 'shaker', 'lofi'] as const) {
      for (const hit of drumHits(pattern, 4)) expect(hit.at).toBeLessThan(4);
    }
    for (const hit of drumHits('waltz', 3)) expect(hit.at).toBeLessThan(3);
  });

  it('brings the theme back in the garden and at the ending', () => {
    expect(SONGS.anniversary.sections.A).toBe(SONGS.title.sections.A);
    expect(SONGS.ending.sections.B).toBe(SONGS.title.sections.B);
  });
});

describe('what plays where', () => {
  it('has music and ambience for every place', () => {
    for (const location of LOCATIONS) {
      expect(musicFor(location.id), location.id).not.toBeNull();
      expect(ambienceFor(location.id), location.id).not.toBeNull();
    }
  });

  it('has a built-in ambience for every place, and a recipe for every sound', () => {
    for (const id of AMBIENCE_IDS) expect(AMBIENCES[id], id).toBeDefined();
    for (const id of SOUND_IDS) expect(typeof SOUND_RECIPES[id], id).toBe('function');
  });

  it('knows what every walkable tile sounds like underfoot', () => {
    const missing: string[] = [];
    for (const [id, tileset] of Object.entries(TILESETS) as [string, TilesetSpec][]) {
      const solid = new Set<string>(tileset.solid ?? []);
      for (const tile of tileset.tiles) {
        if (!solid.has(tile) && !hasSurface(tile)) missing.push(`${id}: ${tile}`);
      }
    }
    expect(missing).toEqual([]);
    expect(surfaceOf('pier')).toBe('wood');
    expect(surfaceOf('ice')).toBe('ice');
    expect(surfaceOf(undefined)).toBe('grass');
    for (const surface of SURFACES) expect(SOUND_IDS).toContain(stepSound(surface));
  });
});

describe('the audio file', () => {
  it('is all built in when missing, and reads recordings, silence and volumes', () => {
    const { list, sink } = issuesFor();
    expect(parseAudioManifest(undefined, list)).toBe(BUILT_IN_AUDIO);
    const manifest = parseAudioManifest(
      {
        music: { anniversary: 'songs/our-song.mp3', title: 'none' },
        sounds: { memory: { src: 'chime.wav', volume: 0.5 } },
      },
      list,
    );
    expect(sink).toEqual([]);
    expect(manifest.music.anniversary).toEqual({
      kind: 'file',
      path: 'assets/audio/songs/our-song.mp3',
      volume: 1,
    });
    expect(manifest.music.title).toEqual({ kind: 'none' });
    expect(manifest.music.mvrc).toEqual({ kind: 'built-in' });
    expect(manifest.sounds.memory).toEqual({
      kind: 'file',
      path: 'assets/audio/chime.wav',
      volume: 0.5,
    });
  });

  it('says what is wrong, and keeps the built-in sound', () => {
    const { list, sink } = issuesFor();
    const manifest = parseAudioManifest(
      {
        music: { anniversry: 'a.mp3', zoo: 'zoo.mid', food: { src: 'food.mp3', volume: 5 } },
        ambience: { mvrc: 'hall.ogg' },
      },
      list,
    );
    const messages = sink.map((issue) => `${issue.level}: ${issue.message}`);
    expect(messages.some((m) => m.startsWith('warning') && m.includes('"anniversary"'))).toBe(true);
    expect(messages.some((m) => m.startsWith('error') && m.includes('zoo.mid'))).toBe(true);
    expect(messages.some((m) => m.startsWith('error') && m.includes('"volume"'))).toBe(true);
    expect(messages.some((m) => m.startsWith('warning') && m.includes('iPhones'))).toBe(true);
    expect(manifest.music.zoo).toEqual({ kind: 'built-in' });
    expect(manifest.ambience.mvrc.kind).toBe('file');
  });

  it('lists every id in the real file, all built in, with no problems', async () => {
    const text = await publicSource.read('assets/audio/audio.json');
    const json: unknown = JSON.parse(text ?? 'null');
    const { list, sink } = issuesFor();
    const manifest = parseAudioManifest(json, list);
    expect(sink).toEqual([]);
    const object = json as Record<string, Record<string, string>>;
    expect(Object.keys(object.music ?? {})).toEqual([...MUSIC_IDS]);
    expect(Object.keys(object.ambience ?? {})).toEqual([...AMBIENCE_IDS]);
    expect(Object.keys(object.sounds ?? {})).toEqual([...SOUND_IDS]);
    expect(manifest).toEqual(BUILT_IN_AUDIO);
  });
});

describe('checking the audio file', () => {
  const AUDIO = 'assets/audio/audio.json';
  const audioIssues = async (changes: Record<string, string | undefined>) =>
    (await validateContent(withChanges(changes))).issues
      .filter((issue) => issue.file === AUDIO)
      .map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

  it('finds the real file fine', async () => {
    expect(await audioIssues({})).toEqual([]);
  });

  it('finds a recording that is there, and says which is missing or misspelled', async () => {
    const issues = await audioIssues({
      [AUDIO]: JSON.stringify({
        music: { anniversary: 'our-song.mp3', title: 'Title.mp3', zoo: 'missing.mp3' },
      }),
      'assets/audio/our-song.mp3': 'x',
      'assets/audio/title.mp3': 'x',
    });
    expect(issues).toHaveLength(2);
    expect(issues[0]).toContain('music.title');
    expect(issues[0]).toContain('"title.mp3"');
    expect(issues[1]).toContain('music.zoo');
    expect(issues[1]).toContain('public/assets/audio/missing.mp3');
  });

  it('warns about a missing audio file, and big recordings', async () => {
    expect((await audioIssues({ [AUDIO]: undefined }))[0]).toMatch(/^warning.*All music/);
    const issues = await audioIssues({
      [AUDIO]: JSON.stringify({ sounds: { memory: 'chime.wav' } }),
      'assets/audio/chime.wav': 'x'.repeat(600 * 1024),
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(/^warning sounds\.memory:.*half a megabyte/);
  });
});

describe('volumes', () => {
  it('goes from silent to full, evenly to the ear', () => {
    expect(volumeGain(0)).toBe(0);
    expect(volumeGain(10)).toBe(1);
    expect(volumeGain(5)).toBeCloseTo(0.25);
    expect(volumeGain(-3)).toBe(0);
    expect(volumeGain(14)).toBe(1);
  });
});
