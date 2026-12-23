/**
 * Reading music written as text: note names ("C5", "F#4", "Bb3"), chord symbols
 * ("Am7", "G/B", "Fmaj7") and melodies on a grid of steps ("E5 - G5 . | C6 - - -").
 */

const LETTERS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** MIDI note number of a note name like "C4" (60), "F#5" or "Bb3"; undefined if not one. */
export function noteToMidi(name: string): number | undefined {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!match) return undefined;
  const [, letter = 'C', accidental, octave = '4'] = match;
  const pitch = (LETTERS[letter] ?? 0) + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return (Number(octave) + 1) * 12 + pitch;
}

/** Pitch class (0–11) of a note letter with an optional accidental ("C#", "Bb"). */
export function pitchClass(name: string): number | undefined {
  const match = /^([A-G])(#|b)?$/.exec(name);
  if (!match) return undefined;
  const [, letter = 'C', accidental] = match;
  const pitch = (LETTERS[letter] ?? 0) + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return (pitch + 12) % 12;
}

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Chord qualities: the intervals above the root, in semitones. */
export const CHORD_QUALITIES: Readonly<Record<string, readonly number[]>> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  add9: [0, 4, 7, 14],
  '9': [0, 4, 7, 10, 14],
  maj9: [0, 4, 7, 11, 14],
  m9: [0, 3, 7, 10, 14],
  dim: [0, 3, 6],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
};

export interface Chord {
  readonly symbol: string;
  /** Pitch class of the root (0 = C). */
  readonly root: number;
  /** Semitones above the root. */
  readonly intervals: readonly number[];
  /** Pitch class of the bass note: the root, or the note after "/". */
  readonly bass: number;
}

/** Reads a chord symbol like "C", "Am7", "F#m", "Bbmaj7" or "G/B"; undefined if not one. */
export function parseChord(symbol: string): Chord | undefined {
  const match = /^([A-G](?:#|b)?)([a-z0-9#]*)(?:\/([A-G](?:#|b)?))?$/.exec(symbol);
  if (!match) return undefined;
  const [, rootName = '', quality = '', bassName] = match;
  const root = pitchClass(rootName);
  const intervals = CHORD_QUALITIES[quality];
  if (root === undefined || !intervals) return undefined;
  const bass = bassName === undefined ? root : pitchClass(bassName);
  if (bass === undefined) return undefined;
  return { symbol, root, intervals, bass };
}

/** The pitch classes a chord contains. */
export function chordPitchClasses(chord: Chord): number[] {
  return [...new Set([...chord.intervals.map((i) => (chord.root + i) % 12), chord.bass])];
}

export interface GridNote {
  /** Step from the start of the line. */
  readonly step: number;
  /** How many steps it lasts (ties included). */
  readonly steps: number;
  readonly midi: number;
}

export type GridResult =
  | { readonly ok: true; readonly notes: readonly GridNote[]; readonly bars: number }
  | { readonly ok: false; readonly reason: string };

/**
 * Reads a melody on a grid: bars split by "|", one token per step: a note name, "-"
 * (the note before carries on) or "." (silence). Every bar must have `stepsPerBar`
 * tokens.
 */
export function parseGrid(text: string, stepsPerBar: number): GridResult {
  const bars = text
    .split('|')
    .map((bar) => bar.trim())
    .filter((bar, index, all) => bar !== '' || index < all.length - 1);
  const notes: { step: number; steps: number; midi: number }[] = [];
  let current: { step: number; steps: number; midi: number } | undefined;
  for (const [barIndex, bar] of bars.entries()) {
    const tokens = bar.split(/\s+/).filter(Boolean);
    if (tokens.length !== stepsPerBar) {
      return {
        ok: false,
        reason: `Bar ${barIndex + 1} has ${tokens.length} steps, not ${stepsPerBar}: "${bar}"`,
      };
    }
    for (const [index, token] of tokens.entries()) {
      const step = barIndex * stepsPerBar + index;
      if (token === '-') {
        if (current) current.steps++;
        continue;
      }
      if (token === '.') {
        current = undefined;
        continue;
      }
      const midi = noteToMidi(token);
      if (midi === undefined) {
        return { ok: false, reason: `"${token}" in bar ${barIndex + 1} is not a note.` };
      }
      current = { step, steps: 1, midi };
      notes.push(current);
    }
  }
  return { ok: true, notes, bars: bars.length };
}

/**
 * Reads a chord line: bars split by "|", each with one or more chords that share the bar
 * evenly ("C | Am | F G | C").
 */
export function parseChordLine(
  text: string,
): { ok: true; bars: readonly (readonly Chord[])[] } | { ok: false; reason: string } {
  const bars: Chord[][] = [];
  for (const [index, bar] of text.split('|').entries()) {
    const symbols = bar.trim().split(/\s+/).filter(Boolean);
    if (symbols.length === 0) return { ok: false, reason: `Bar ${index + 1} has no chord.` };
    const chords: Chord[] = [];
    for (const symbol of symbols) {
      const chord = parseChord(symbol);
      if (!chord) return { ok: false, reason: `"${symbol}" in bar ${index + 1} is not a chord.` };
      chords.push(chord);
    }
    bars.push(chords);
  }
  return { ok: true, bars };
}
