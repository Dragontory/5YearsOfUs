import { createRng } from '../utils/random';
import {
  chordPitchClasses,
  parseChordLine,
  parseGrid,
  type Chord,
  type GridNote,
} from './notation';
import {
  STEPS_PER_BEAT,
  type ChordPattern,
  type DrumId,
  type DrumPattern,
  type InstrumentId,
  type Part,
  type Song,
} from './songs';

/** One note to play, in beats from the start of the loop. */
export interface NoteEvent {
  readonly time: number;
  readonly duration: number;
  readonly sound: InstrumentId | DrumId;
  readonly drum: boolean;
  /** MIDI note (drums: 0). */
  readonly midi: number;
  /** 0–1, with the part's volume included. */
  readonly velocity: number;
  readonly reverb: number;
}

export interface Arrangement {
  /** Sorted by time. */
  readonly events: readonly NoteEvent[];
  /** Length of one loop, in beats. */
  readonly beats: number;
  readonly secondsPerBeat: number;
}

/** One chord's place in the loop. */
interface ChordSpan {
  readonly chord: Chord;
  readonly start: number;
  readonly length: number;
  /** The bar it starts in, and where the bar starts. */
  readonly barStart: number;
  readonly next: Chord;
}

export class SongError extends Error {}

/** Turns a song into the notes of one loop. Throws SongError if it is written wrongly. */
export function arrange(song: Song): Arrangement {
  const bar = song.beatsPerBar;
  const stepsPerBar = bar * STEPS_PER_BEAT;
  const spans: ChordSpan[] = [];
  const melody: { note: GridNote; offset: number }[] = [];
  let barCount = 0;

  for (const name of song.form) {
    const section = song.sections[name];
    if (!section) throw new SongError(`The form names a section "${name}" that isn't there.`);
    const chords = parseChordLine(section.chords);
    if (!chords.ok) throw new SongError(`Section ${name}: ${chords.reason}`);
    if (section.melody !== undefined) {
      const grid = parseGrid(section.melody, stepsPerBar);
      if (!grid.ok) throw new SongError(`Section ${name}: ${grid.reason}`);
      if (grid.bars !== chords.bars.length) {
        throw new SongError(
          `Section ${name} has ${chords.bars.length} bars of chords but ${grid.bars} of melody.`,
        );
      }
      for (const note of grid.notes) melody.push({ note, offset: barCount * bar });
    }
    for (const [index, chordsInBar] of chords.bars.entries()) {
      const barStart = (barCount + index) * bar;
      const length = bar / chordsInBar.length;
      chordsInBar.forEach((chord, i) => {
        spans.push({ chord, start: barStart + i * length, length, barStart, next: chord });
      });
    }
    barCount += chords.bars.length;
  }
  // Each chord knows the one after it (the last loops round to the first).
  const linked = spans.map((span, i) => ({ ...span, next: spans[(i + 1) % spans.length]!.chord }));

  const beats = barCount * bar;
  const events: NoteEvent[] = [];
  const rng = createRng(song.bpm * 31 + beats);
  const vary = (velocity: number): number => velocity * (0.92 + rng() * 0.12);

  for (const part of song.parts) {
    const reverb = part.reverb ?? 0.25;
    const tonal = (instrument: InstrumentId): Add => {
      return (time, duration, midi, velocity) => {
        events.push({
          time,
          duration,
          sound: instrument,
          drum: false,
          midi: midi + song.transpose,
          velocity: vary(velocity) * part.volume,
          reverb,
        });
      };
    };
    const add = part.role === 'drums' ? () => undefined : tonal(part.instrument);
    switch (part.role) {
      case 'melody':
        for (const { note, offset } of melody) {
          const time = offset + note.step / STEPS_PER_BEAT;
          const duration = (note.steps / STEPS_PER_BEAT) * 0.95;
          add(time, duration, note.midi + 12 * (part.octave ?? 0), accentAt(time, bar));
        }
        break;
      case 'chords':
        chordEvents(linked, part, bar, add);
        break;
      case 'bass':
        bassEvents(linked, part, bar, add);
        break;
      case 'drums':
        for (let start = 0; start < beats; start += bar) {
          for (const hit of drumHits(part.pattern, bar)) {
            events.push({
              time: start + hit.at,
              duration: 0.25,
              sound: hit.drum,
              drum: true,
              midi: 0,
              velocity: vary(hit.velocity) * part.volume,
              reverb,
            });
          }
        }
        break;
    }
  }

  const swing = song.swing ?? 0;
  const swung = events.map((event) =>
    swing > 0 && isOffbeatEighth(event.time) ? { ...event, time: event.time + swing * 0.5 } : event,
  );
  swung.sort((a, b) => a.time - b.time);
  return { events: swung, beats, secondsPerBeat: 60 / song.bpm };
}

/** A little stronger on the first beat of the bar. */
function accentAt(time: number, beatsPerBar: number): number {
  const inBar = time % beatsPerBar;
  if (inBar === 0) return 1;
  return Number.isInteger(inBar) ? 0.88 : 0.8;
}

function isOffbeatEighth(time: number): boolean {
  return Math.abs((time % 1) - 0.5) < 1e-6;
}

/**
 * The chord's notes stacked from just above `register`, in the inversion nearest the
 * previous voicing, so the harmony moves smoothly.
 */
export function voiceChord(chord: Chord, register: number, previous?: readonly number[]): number[] {
  // Big chords drop their fifth so they stay four notes at most.
  let classes = chordPitchClasses(chord);
  if (classes.length > 4) classes = classes.filter((pc) => pc !== (chord.root + 7) % 12);
  const candidates: number[][] = [];
  for (let rotation = 0; rotation < classes.length; rotation++) {
    const order = [...classes.slice(rotation), ...classes.slice(0, rotation)];
    const voicing: number[] = [];
    for (const pc of order) {
      const floor = voicing.length === 0 ? register : voicing[voicing.length - 1]! + 1;
      voicing.push(floor + ((pc - floor + 120) % 12));
    }
    candidates.push(voicing);
  }
  if (!previous || previous.length === 0) return candidates[0]!;
  const centre = (notes: readonly number[]): number =>
    notes.reduce((sum, n) => sum + n, 0) / notes.length;
  const target = centre(previous);
  let best = candidates[0]!;
  for (const candidate of candidates) {
    if (Math.abs(centre(candidate) - target) < Math.abs(centre(best) - target)) best = candidate;
  }
  return best;
}

type Add = (time: number, duration: number, midi: number, velocity: number) => void;

function chordEvents(
  spans: readonly ChordSpan[],
  part: Extract<Part, { role: 'chords' }>,
  bar: number,
  add: Add,
): void {
  let previous: number[] | undefined;
  for (const span of spans) {
    const voicing = voiceChord(span.chord, part.register, previous);
    previous = voicing;
    for (const hit of chordHits(part.pattern, bar, span, voicing)) {
      add(hit.at, hit.length, hit.midi, hit.velocity);
    }
  }
}

interface Hit {
  readonly at: number;
  readonly length: number;
  readonly midi: number;
  readonly velocity: number;
}

/** Times (in beats from the bar's start) a pattern plays at. */
function patternTimes(pattern: ChordPattern, bar: number): number[] {
  const every = (step: number, from = 0): number[] => {
    const times: number[] = [];
    for (let t = from; t < bar - 1e-6; t += step) times.push(t);
    return times;
  };
  switch (pattern) {
    case 'pad':
      return [0];
    case 'block':
      return every(1);
    case 'strum':
      return bar === 3 ? [0] : [0, 2];
    case 'waltz':
      return every(1, 1);
    case 'offbeat':
      return every(1, 0.5);
    case 'bossa':
      return bar === 3 ? [0, 1.5] : [0, 0.75, 1.5, 2.5, 3.25];
    case 'arp-up':
    case 'arp-updown':
    case 'broken':
      return every(0.5);
  }
}

function chordHits(
  pattern: ChordPattern,
  bar: number,
  span: ChordSpan,
  voicing: readonly number[],
): Hit[] {
  const hits: Hit[] = [];
  const end = span.start + span.length;
  const times = patternTimes(pattern, bar)
    .map((t) => span.barStart + t)
    .filter((t) => t >= span.start - 1e-6 && t < end - 1e-6);
  // A pad or strum still sounds when a chord starts between its beats.
  if ((pattern === 'pad' || pattern === 'strum') && times[0] !== span.start) {
    times.unshift(span.start);
  }
  const arpeggio =
    pattern === 'broken'
      ? [0, 2, 1, 2].map((i) => voicing[i % voicing.length]!)
      : pattern === 'arp-updown'
        ? [...voicing, voicing[0]! + 12, ...voicing.slice(1).reverse()]
        : [...voicing, voicing[0]! + 12];
  times.forEach((at, index) => {
    switch (pattern) {
      case 'pad':
        for (const midi of voicing) hits.push({ at, length: end - at, midi, velocity: 0.55 });
        break;
      case 'strum':
        voicing.forEach((midi, i) =>
          hits.push({ at: at + i * 0.03, length: 1.8, midi, velocity: 0.6 }),
        );
        break;
      case 'block':
      case 'waltz':
      case 'offbeat':
      case 'bossa':
        for (const midi of voicing) {
          hits.push({ at, length: pattern === 'waltz' ? 0.8 : 0.45, midi, velocity: 0.5 });
        }
        break;
      case 'arp-up':
      case 'arp-updown':
      case 'broken': {
        const midi = arpeggio[index % arpeggio.length]!;
        hits.push({ at, length: 1.2, midi, velocity: index % 2 === 0 ? 0.62 : 0.5 });
        break;
      }
    }
  });
  return hits;
}

/** The note `pc` in the octave just above `register`. */
function placeAbove(pc: number, register: number): number {
  return register + ((pc - register + 120) % 12);
}

function bassEvents(
  spans: readonly ChordSpan[],
  part: Extract<Part, { role: 'bass' }>,
  bar: number,
  add: Add,
): void {
  for (const span of spans) {
    const root = placeAbove(span.chord.bass, part.register);
    const fifth = placeAbove((span.chord.root + 7) % 12, part.register);
    const third = placeAbove(
      (span.chord.root + (span.chord.intervals[1] ?? 4)) % 12,
      part.register,
    );
    const end = span.start + span.length;
    const at = (beat: number): number => span.barStart + beat;
    const inSpan = (time: number): boolean => time >= span.start - 1e-6 && time < end - 1e-6;
    switch (part.pattern) {
      case 'root':
        add(span.start, span.length * 0.95, root, 0.8);
        break;
      case 'waltz':
        add(span.start, Math.min(span.length, bar) * 0.6, root, 0.8);
        break;
      case 'root-fifth':
        add(span.start, Math.min(span.length, 2) * 0.9, root, 0.8);
        if (span.length >= 4) add(at(2), 1.8, fifth, 0.65);
        break;
      case 'pulse':
        for (let t = span.start; t < end - 1e-6; t += 0.5) {
          add(t, 0.42, root, t % 1 === 0 ? 0.75 : 0.55);
        }
        break;
      case 'bossa':
        for (const [beat, note] of [
          [0, root],
          [1.5, fifth],
          [2, root],
          [3.5, fifth],
        ] as const) {
          if (beat < bar && inSpan(at(beat))) add(at(beat), 0.45, note, beat % 1 === 0 ? 0.8 : 0.6);
        }
        if (!inSpan(at(0))) add(span.start, 0.45, root, 0.8);
        break;
      case 'walking': {
        const nextRoot = placeAbove(span.next.bass, part.register);
        const approach = nextRoot - 1 >= part.register ? nextRoot - 1 : nextRoot + 1;
        const line = [root, third, fifth, approach];
        const count = Math.round(span.length);
        for (let i = 0; i < count; i++) {
          const note = i === count - 1 && count > 1 ? approach : line[i % 3]!;
          add(span.start + i, 0.9, note, i === 0 ? 0.8 : 0.66);
        }
        break;
      }
    }
  }
}

interface DrumHit {
  readonly at: number;
  readonly drum: DrumId;
  readonly velocity: number;
}

/** One bar of a drum pattern. */
export function drumHits(pattern: DrumPattern, bar: number): DrumHit[] {
  const hits: DrumHit[] = [];
  const hit = (drum: DrumId, velocity: number, ...times: number[]): void => {
    for (const at of times) if (at < bar) hits.push({ at, drum, velocity });
  };
  const eighths = Array.from({ length: bar * 2 }, (_, i) => i / 2);
  switch (pattern) {
    case 'soft-pop':
      hit('kick', 0.8, 0, 2);
      hit('snare', 0.5, 1, 3);
      for (const t of eighths) hit('hat', t % 1 === 0 ? 0.4 : 0.25, t);
      break;
    case 'march':
      hit('kick', 0.7, 0, 2);
      hit('snare', 0.55, 1, 3);
      hit('snare', 0.25, 3.5);
      for (const t of eighths) hit('hat', 0.22, t);
      break;
    case 'brush':
      hit('kick', 0.45, 0, 2);
      hit('brush', 0.6, 1, 3);
      for (let t = 0; t < bar; t++) hit('hat', 0.3, t, t + 0.5);
      break;
    case 'bossa':
      hit('kick', 0.5, 0, 1.5, 2, 3.5);
      hit('rim', 0.45, 0, 0.75, 1.5, 2.5, 3);
      for (let t = 0; t < bar; t += 0.25) hit('shaker', t % 1 === 0 ? 0.35 : 0.2, t);
      break;
    case 'shaker':
      for (const t of eighths) hit('shaker', t % 1 === 0 ? 0.45 : 0.28, t);
      break;
    case 'waltz':
      hit('kick', 0.6, 0);
      hit('shaker', 0.35, 1, 2);
      break;
    case 'lofi':
      hit('kick', 0.7, 0, 1.75, 2.5);
      hit('snare', 0.45, 1, 3);
      for (const t of eighths) hit('hat', t % 1 === 0 ? 0.3 : 0.2, t);
      break;
  }
  return hits;
}
