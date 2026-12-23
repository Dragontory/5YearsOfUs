import type { MusicId } from './catalog';

/**
 * The game's music, written for it, as data: each piece's chords, melodies and the
 * instruments that play them. arrange.ts turns a song into notes and synth.ts plays them,
 * so changing a tune means editing text here, and replacing one with a recording means
 * a line in public/assets/audio/audio.json.
 *
 * Melodies are written in C (or A minor) on a grid of eighth notes and moved into each
 * song's key by `transpose`. A token is a note ("E5"), "-" (the note goes on) or "."
 * (silence); bars are split by "|". Chords share their bar evenly ("F G").
 */

export const INSTRUMENT_IDS = [
  'musicbox',
  'bell',
  'piano',
  'epiano',
  'pluck',
  'harp',
  'marimba',
  'vibes',
  'flute',
  'lead',
  'brass',
  'pad',
  'strings',
  'bass',
  'upright',
] as const;
export type InstrumentId = (typeof INSTRUMENT_IDS)[number];

export const DRUM_IDS = ['kick', 'snare', 'brush', 'hat', 'shaker', 'rim'] as const;
export type DrumId = (typeof DRUM_IDS)[number];

export type ChordPattern =
  'pad' | 'block' | 'strum' | 'waltz' | 'offbeat' | 'arp-up' | 'arp-updown' | 'broken' | 'bossa';
export type BassPattern = 'root' | 'root-fifth' | 'waltz' | 'walking' | 'pulse' | 'bossa';
export type DrumPattern = 'soft-pop' | 'brush' | 'march' | 'bossa' | 'shaker' | 'waltz' | 'lofi';

export interface Section {
  /** One bar per "|"; chords in a bar share it evenly. */
  readonly chords: string;
  /** Optional: a melody with as many bars as the chords. */
  readonly melody?: string;
}

interface PartBase {
  /** 0–1, how loud this part is in the mix. */
  readonly volume: number;
  /** 0–1, how much of it goes to the reverb. */
  readonly reverb?: number;
}

export type Part =
  | (PartBase & {
      readonly role: 'melody';
      readonly instrument: InstrumentId;
      /** Octaves up (+) or down (−) from the written melody. */
      readonly octave?: number;
    })
  | (PartBase & {
      readonly role: 'chords';
      readonly instrument: InstrumentId;
      readonly pattern: ChordPattern;
      /** MIDI note the voicings stay just above (60 = middle C). */
      readonly register: number;
    })
  | (PartBase & {
      readonly role: 'bass';
      readonly instrument: InstrumentId;
      readonly pattern: BassPattern;
      /** MIDI note the bass line stays just above (36 = the C two octaves below middle C). */
      readonly register: number;
    })
  | (PartBase & { readonly role: 'drums'; readonly pattern: DrumPattern });

export interface Song {
  readonly bpm: number;
  readonly beatsPerBar: 3 | 4;
  /** Semitones from the written key (C) to the song's key. */
  readonly transpose: number;
  /** 0–0.3: how much later the off-beat eighths fall (a lilt or a swing). */
  readonly swing?: number;
  readonly sections: Readonly<Record<string, Section>>;
  /** The order the sections play in, looping. */
  readonly form: readonly string[];
  readonly parts: readonly Part[];
  /** 0–1, the whole song's level. */
  readonly volume?: number;
}

/** Eighth-note steps per beat in every melody. */
export const STEPS_PER_BEAT = 2;

/**
 * The game's theme, "Our Little World": a waltz first heard on the title screen. It comes
 * back softly in the anniversary garden and in full at the ending.
 */
const THEME_A: Section = {
  chords: 'C | G/B | Am | Em | F | F | G7 | C',
  melody:
    'E5 - G5 - C6 - | B5 - - - G5 - | A5 - G5 - E5 - | G5 - - - - - | ' +
    'F5 - A5 - D6 - | C6 - - - A5 - | G5 - E5 - D5 - | C5 - - - - -',
};
const THEME_B: Section = {
  chords: 'Am | G | C | C | Dm | F | G | G7',
  melody:
    'A5 - - - B5 C6 | D6 - C6 - B5 - | C6 - - - G5 - | E5 - - - - - | ' +
    'F5 - E5 - F5 - | A5 - - - G5 - | D5 - E5 - D5 - | G5 - - - - -',
};

export const SONGS: Readonly<Record<MusicId, Song>> = {
  title: {
    bpm: 84,
    beatsPerBar: 3,
    transpose: 0,
    sections: { A: THEME_A, B: THEME_B },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'musicbox', volume: 0.55, reverb: 0.45 },
      { role: 'chords', instrument: 'harp', pattern: 'waltz', register: 55, volume: 0.22 },
      { role: 'chords', instrument: 'pad', pattern: 'pad', register: 52, volume: 0.1, reverb: 0.5 },
      { role: 'bass', instrument: 'bass', pattern: 'waltz', register: 36, volume: 0.3 },
    ],
  },

  // Chapter 1: bright and bouncy, like a rally.
  mvrc: {
    bpm: 116,
    beatsPerBar: 4,
    transpose: 2,
    sections: {
      A: {
        chords: 'C | G | Am | F | C | G | F G | C',
        melody:
          'E5 . G5 . C6 . G5 . | D5 . G5 . B5 . G5 . | C5 . E5 . A5 - G5 . | F5 - E5 - C5 - . . | ' +
          'E5 . G5 . C6 . E6 . | D6 - B5 - G5 - . . | A5 . F5 . G5 . B5 . | C6 - - - . . . .',
      },
      B: {
        chords: 'Am | Em | F | C | Dm | G | Em Am | Dm G',
        melody:
          'A5 . C6 . B5 . A5 . | G5 - E5 - . . B4 . | A5 . C6 . A5 . F5 . | G5 - - - E5 . . . | ' +
          'F5 . A5 . D6 . A5 . | G5 . B5 . D6 - B5 . | G5 . E5 . A5 . C6 . | D6 . C6 . B5 . G5 .',
      },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'lead', volume: 0.32, reverb: 0.2 },
      { role: 'chords', instrument: 'pluck', pattern: 'broken', register: 55, volume: 0.2 },
      { role: 'bass', instrument: 'bass', pattern: 'root-fifth', register: 36, volume: 0.32 },
      { role: 'drums', pattern: 'soft-pop', volume: 0.3 },
    ],
  },

  // Chapter 2: a skater's waltz.
  'ice-skating': {
    bpm: 96,
    beatsPerBar: 3,
    transpose: 5,
    sections: {
      A: {
        chords: 'C | Am | Dm | G7 | C | Am | Dm G7 | C',
        melody:
          'E5 - - - G5 - | C6 - - - B5 - | A5 - - - F5 - | D5 - - - - - | ' +
          'E5 - G5 - C6 - | E6 - - - C6 - | D6 - C6 - B5 - | C6 - - - - -',
      },
      B: {
        chords: 'F | C | G7 | C | F | C | Dm G7 | C',
        melody:
          'A5 - - - C6 - | G5 - - - E5 - | F5 - - - D5 - | E5 - - - - - | ' +
          'A5 - C6 - F6 - | E6 - - - G5 - | F5 - A5 - G5 - | C6 - - - - -',
      },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'bell', octave: -1, volume: 0.42, reverb: 0.5 },
      { role: 'chords', instrument: 'harp', pattern: 'waltz', register: 55, volume: 0.2 },
      {
        role: 'chords',
        instrument: 'strings',
        pattern: 'pad',
        register: 52,
        volume: 0.12,
        reverb: 0.5,
      },
      { role: 'bass', instrument: 'bass', pattern: 'waltz', register: 36, volume: 0.3 },
      { role: 'drums', pattern: 'waltz', volume: 0.16 },
    ],
  },

  // Chapter 3: an easy walk in the park.
  'beachwood-park': {
    bpm: 92,
    beatsPerBar: 4,
    transpose: 7,
    sections: {
      A: {
        chords: 'C | Em | F | C | Am | Em | F | G',
        melody:
          'G5 - - E5 G5 - C6 - | B5 - - - G5 - E5 - | A5 - - G5 F5 - A5 - | G5 - - - - - . . | ' +
          'E5 - - C5 E5 - A5 - | G5 - - - E5 - B4 - | C5 - - D5 F5 - A5 - | G5 - - - - - . .',
      },
      B: {
        chords: 'F | G | Em | Am | Dm | G | C | C',
        melody:
          'A5 - - - C6 - A5 - | B5 - - - D6 - B5 - | G5 - - - E5 - G5 - | A5 - - - - - . . | ' +
          'F5 - - - A5 - D6 - | B5 - - - G5 - D5 - | E5 - - - G5 - C6 - | C6 - - - - - . .',
      },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'flute', octave: -1, volume: 0.36, reverb: 0.35 },
      { role: 'chords', instrument: 'pluck', pattern: 'arp-updown', register: 52, volume: 0.2 },
      { role: 'bass', instrument: 'bass', pattern: 'root-fifth', register: 36, volume: 0.28 },
      { role: 'drums', pattern: 'shaker', volume: 0.16 },
    ],
  },

  // Chapter 4: warm, unhurried, golden hour.
  cleveland: {
    bpm: 80,
    beatsPerBar: 4,
    transpose: 2,
    swing: 0.12,
    sections: {
      A: {
        chords: 'Cmaj7 | Am7 | Dm7 | G7 | Cmaj7 | Am7 | Fmaj7 | G7',
        melody:
          'E5 - - - G5 - B5 - | A5 - - - G5 - E5 - | F5 - - - A5 - C6 - | B5 - - - - - . . | ' +
          'G5 - - - E5 - G5 - | C6 - - - B5 - A5 - | A5 - - - G5 - F5 - | G5 - - - - - . .',
      },
      B: {
        chords: 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | G7',
        melody:
          'A5 - - - C6 - E6 - | D6 - - - B5 - G5 - | F5 - - - A5 - C6 - | B5 - - - G5 - - - | ' +
          'A5 - C6 - E6 - C6 - | B5 - G5 - E5 - D5 - | F5 - - - E5 - D5 - | D5 - - - - - . .',
      },
    },
    form: ['A', 'B', 'A', 'B'],
    parts: [
      { role: 'melody', instrument: 'epiano', octave: -1, volume: 0.36, reverb: 0.3 },
      { role: 'chords', instrument: 'epiano', pattern: 'offbeat', register: 52, volume: 0.16 },
      { role: 'chords', instrument: 'pad', pattern: 'pad', register: 48, volume: 0.1, reverb: 0.4 },
      { role: 'bass', instrument: 'upright', pattern: 'root-fifth', register: 36, volume: 0.32 },
      { role: 'drums', pattern: 'lofi', volume: 0.22 },
    ],
  },

  // Chapter 5: playful, on marimba.
  zoo: {
    bpm: 120,
    beatsPerBar: 4,
    transpose: 9,
    sections: {
      A: {
        chords: 'C | F | C | G | C | F | Am G | C',
        melody:
          'C5 . E5 . G5 . A5 G5 | F5 . A5 . C6 . A5 . | G5 . E5 . G5 . C6 . | D6 - - . B5 . G5 . | ' +
          'C6 . A5 . G5 . E5 G5 | A5 . C6 . F5 . A5 . | E5 . A5 . D5 . G5 . | C5 - - - . . . .',
      },
      B: {
        chords: 'Am | Em | F | G | Am | Em | F | G',
        melody:
          'A5 . . E5 A5 . C6 . | B5 . . G5 E5 . G5 . | A5 . . F5 C6 . A5 . | G5 . B5 . D6 . . . | ' +
          'E6 . D6 . C6 . A5 . | B5 . G5 . E5 . G5 . | A5 . F5 . C5 . F5 . | G5 . . . D5 . G5 .',
      },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'marimba', octave: -1, volume: 0.45, reverb: 0.2 },
      { role: 'chords', instrument: 'pluck', pattern: 'offbeat', register: 55, volume: 0.15 },
      { role: 'bass', instrument: 'bass', pattern: 'root-fifth', register: 33, volume: 0.3 },
      { role: 'drums', pattern: 'bossa', volume: 0.2 },
    ],
  },

  // Chapter 6: a gentle campus march.
  'ohio-state': {
    bpm: 104,
    beatsPerBar: 4,
    transpose: -2,
    sections: {
      A: {
        chords: 'C | F | C | G | C | F | G | C',
        melody:
          'C5 - - E5 G5 - G5 - | A5 - - G5 F5 - A5 - | G5 - - E5 C5 - E5 - | D5 - - - - - . . | ' +
          'C5 - - E5 G5 - C6 - | A5 - - C6 F5 - A5 - | G5 - - B5 D6 - B5 - | C6 - - - - - . .',
      },
      B: {
        chords: 'Am | Em | F | C | F | C | Dm | G',
        melody:
          'E5 - - A5 C6 - A5 - | B5 - - G5 E5 - G5 - | A5 - - C6 F6 - C6 - | E6 - - - C6 - - - | ' +
          'C6 - - A5 F5 - A5 - | G5 - - E5 C5 - E5 - | F5 - - A5 D6 - A5 - | B5 - - - D6 - . .',
      },
    },
    form: ['A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'brass', octave: -1, volume: 0.3, reverb: 0.3 },
      { role: 'chords', instrument: 'piano', pattern: 'block', register: 52, volume: 0.14 },
      { role: 'bass', instrument: 'bass', pattern: 'root-fifth', register: 34, volume: 0.32 },
      { role: 'drums', pattern: 'march', volume: 0.22 },
    ],
  },

  // Chapter 7: breezy and sunny, a little bossa.
  'ucsd-san-diego': {
    bpm: 100,
    beatsPerBar: 4,
    transpose: 4,
    sections: {
      A: {
        chords: 'Cmaj7 | Dm7 | Em7 | Dm7 | Cmaj7 | Am7 | Dm7 | G7',
        melody:
          'E5 - - G5 - - B5 - | A5 - F5 - - - . . | G5 - - B5 - - D6 - | C6 - A5 - - - . . | ' +
          'E5 - G5 - B5 - C6 - | E6 - C6 - A5 - G5 - | F5 - A5 - C6 - D6 - | B5 - - - G5 - . .',
      },
      B: {
        chords: 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | G7',
        melody:
          'A5 - - C6 E6 - - . | D6 - - B5 G5 - - . | C6 - - A5 F5 - - . | E5 - - G5 B5 - - . | ' +
          'C6 - A5 - F5 - A5 - | B5 - G5 - E5 - G5 - | A5 - F5 - D5 - F5 - | G5 - - - - - . .',
      },
    },
    form: ['A', 'B', 'A', 'B'],
    parts: [
      { role: 'melody', instrument: 'flute', octave: -1, volume: 0.34, reverb: 0.3 },
      { role: 'chords', instrument: 'pluck', pattern: 'bossa', register: 52, volume: 0.18 },
      { role: 'bass', instrument: 'upright', pattern: 'bossa', register: 36, volume: 0.32 },
      { role: 'drums', pattern: 'bossa', volume: 0.2 },
    ],
  },

  // Chapter 8: a magical parade of bells and strings.
  disneyland: {
    bpm: 108,
    beatsPerBar: 4,
    transpose: 3,
    sections: {
      A: {
        chords: 'C | Am | Dm | G | C | Am | F G | C',
        melody:
          'G5 - C6 - E6 - D6 C6 | E6 - - - C6 - A5 - | F5 - A5 - D6 - C6 A5 | B5 - - - G5 - . . | ' +
          'G5 - C6 - E6 - G6 - | A6 - G6 - E6 - C6 - | C6 - A5 - B5 - D6 - | C6 - - - - - . .',
      },
      B: {
        chords: 'F | G | Em | Am | Dm | G | C | C',
        melody:
          'A5 - - C6 F6 - - . | G6 - - D6 B5 - - . | E6 - - B5 G5 - - . | A5 - C6 - E6 - - . | ' +
          'F6 - - D6 A5 - - . | B5 - D6 - G6 - - . | E6 - - G6 C6 - - . | C6 - - - - - . .',
      },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'bell', octave: -1, volume: 0.4, reverb: 0.45 },
      { role: 'melody', instrument: 'strings', octave: -1, volume: 0.14, reverb: 0.4 },
      { role: 'chords', instrument: 'harp', pattern: 'arp-up', register: 55, volume: 0.18 },
      { role: 'bass', instrument: 'bass', pattern: 'root-fifth', register: 34, volume: 0.3 },
      { role: 'drums', pattern: 'soft-pop', volume: 0.18 },
    ],
  },

  // Chapter 9: slow and dreamy as the sun goes down.
  'newport-beach': {
    bpm: 72,
    beatsPerBar: 4,
    transpose: 9,
    sections: {
      A: {
        chords: 'Fmaj7 | Cmaj7 | Am7 | G | Fmaj7 | Cmaj7 | Dm7 | G',
        melody:
          'A5 - - - - - C6 - | B5 - - - G5 - - - | C6 - - - B5 - A5 - | G5 - - - - - - - | ' +
          'A5 - - - C6 - E6 - | D6 - - - - - C6 - | A5 - - - F5 - - - | G5 - - - - - . .',
      },
      B: {
        chords: 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | G',
        melody:
          'C6 - - - E6 - - - | D6 - - - B5 - - - | A5 - - - C6 - - - | G5 - - - E5 - - - | ' +
          'F5 - A5 - C6 - E6 - | D6 - - - B5 - G5 - | A5 - - - F5 - D5 - | G5 - - - - - . .',
      },
    },
    form: ['A', 'B'],
    parts: [
      { role: 'melody', instrument: 'piano', octave: -1, volume: 0.4, reverb: 0.5 },
      { role: 'chords', instrument: 'pluck', pattern: 'arp-up', register: 52, volume: 0.14 },
      {
        role: 'chords',
        instrument: 'pad',
        pattern: 'pad',
        register: 48,
        volume: 0.14,
        reverb: 0.5,
      },
      { role: 'bass', instrument: 'bass', pattern: 'root', register: 36, volume: 0.26 },
    ],
  },

  // Chapter 10: a cozy, swinging night market.
  food: {
    bpm: 92,
    beatsPerBar: 4,
    transpose: 5,
    swing: 0.2,
    sections: {
      A: {
        chords: 'Cmaj7 | A7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | Cmaj7',
        melody:
          'E5 . G5 . B5 - A5 . | C#6 - - . A5 . G5 . | F5 . A5 . C6 - B5 . | D6 - - . B5 . . . | ' +
          'G5 . B5 . D6 - B5 . | C#6 . E6 . G6 - E6 . | F6 . D6 . B5 . G5 . | C6 - - - . . . .',
      },
      B: {
        chords: 'Fmaj7 | Bb7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | G7',
        melody:
          'A5 . C6 . E6 - C6 . | D6 - - . Bb5 . Ab5 . | G5 . B5 . D6 - B5 . | C#6 - - . E6 . . . | ' +
          'F5 . A5 . C6 . A5 . | B5 . D6 . F6 - D6 . | E6 - - . C6 . G5 . | F5 - - . D5 . . .',
      },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'vibes', octave: -1, volume: 0.4, reverb: 0.3 },
      { role: 'chords', instrument: 'epiano', pattern: 'offbeat', register: 52, volume: 0.16 },
      { role: 'bass', instrument: 'upright', pattern: 'walking', register: 36, volume: 0.34 },
      { role: 'drums', pattern: 'brush', volume: 0.22 },
    ],
  },

  // Chapter 11: the theme again, slowly, on the piano under the stars.
  anniversary: {
    bpm: 68,
    beatsPerBar: 3,
    transpose: 5,
    sections: { A: THEME_A, B: THEME_B },
    form: ['A', 'B', 'A'],
    parts: [
      { role: 'melody', instrument: 'piano', octave: -1, volume: 0.45, reverb: 0.55 },
      { role: 'chords', instrument: 'harp', pattern: 'arp-up', register: 50, volume: 0.15 },
      {
        role: 'chords',
        instrument: 'strings',
        pattern: 'pad',
        register: 48,
        volume: 0.12,
        reverb: 0.6,
      },
      { role: 'bass', instrument: 'bass', pattern: 'waltz', register: 33, volume: 0.24 },
    ],
  },

  // The ending: the theme in full.
  ending: {
    bpm: 76,
    beatsPerBar: 3,
    transpose: 7,
    sections: { A: THEME_A, B: THEME_B },
    form: ['A', 'B', 'A', 'A'],
    parts: [
      { role: 'melody', instrument: 'strings', octave: -1, volume: 0.32, reverb: 0.5 },
      { role: 'melody', instrument: 'bell', volume: 0.16, reverb: 0.6 },
      { role: 'chords', instrument: 'piano', pattern: 'arp-up', register: 50, volume: 0.2 },
      {
        role: 'chords',
        instrument: 'pad',
        pattern: 'pad',
        register: 45,
        volume: 0.12,
        reverb: 0.6,
      },
      { role: 'bass', instrument: 'bass', pattern: 'waltz', register: 31, volume: 0.32 },
      { role: 'drums', pattern: 'waltz', volume: 0.12 },
    ],
  },

  // The secret place: slow and starlit, almost still.
  'next-chapter': {
    bpm: 60,
    beatsPerBar: 4,
    transpose: 2,
    sections: {
      A: {
        chords: 'Cmaj7 | Fmaj7 | Am7 | Fmaj7 | Cmaj7 | Fmaj7 | Dm7 | G',
        melody:
          'G5 - - - - - - - | A5 - - - - - E6 - | C6 - - - - - - - | A5 - - - - - . . | ' +
          'E6 - - - - - D6 - | C6 - - - - - A5 - | F5 - - - - - E5 - | D5 - - - - - . .',
      },
    },
    form: ['A', 'A'],
    parts: [
      { role: 'melody', instrument: 'bell', volume: 0.3, reverb: 0.7 },
      { role: 'chords', instrument: 'pad', pattern: 'pad', register: 48, volume: 0.2, reverb: 0.7 },
      { role: 'chords', instrument: 'harp', pattern: 'arp-up', register: 55, volume: 0.08 },
      { role: 'bass', instrument: 'bass', pattern: 'root', register: 33, volume: 0.16 },
    ],
    // A quiet piece; brought up to sit with the others.
    volume: 1.5,
  },
};
