import type { CharacterDefinition } from '../characters/types';

/**
 * Visitors strolling about the theme park in the background, in bright summer clothes,
 * some carrying a balloon (an index into art/rideArt.ts' BALLOON_COLORS). Drawn with the
 * same character parts as everyone else; not personal content, so they live in code. A
 * map asks for up to MAX_VISITORS of them (maps/mapTypes.ts). They walk the walkways as
 * the students do.
 */
export interface Visitor {
  readonly definition: CharacterDefinition;
  readonly balloon?: number;
}

export const VISITORS: readonly Visitor[] = [
  {
    definition: {
      id: 'visitor-1',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#f1d0b5',
        eyes: '#2b1d2a',
        hair: { style: 'long', color: '#3a2a22' },
        top: { style: 'tee', color: '#ff8fc8' },
        bottom: { style: 'shorts', color: '#e8e2d0' },
        shoes: '#ffffff',
      },
    },
    balloon: 0,
  },
  {
    definition: {
      id: 'visitor-2',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#c68e65',
        eyes: '#1d1416',
        hair: { style: 'short', color: '#1d1416' },
        top: { style: 'tee', color: '#5fb8ff' },
        bottom: { style: 'shorts', color: '#c9b48a' },
        shoes: '#3b3030',
      },
    },
  },
  {
    definition: {
      id: 'visitor-3',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#8d5a3b',
        eyes: '#2b1d2a',
        hair: { style: 'bob', color: '#1d1416' },
        top: { style: 'tee', color: '#ffd34d' },
        bottom: { style: 'skirt', color: '#5b6fc4' },
        shoes: '#f4ead8',
      },
    },
  },
  {
    definition: {
      id: 'visitor-4',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#f3cfae',
        eyes: '#1d1416',
        hair: { style: 'fluffy', color: '#b0603a' },
        top: { style: 'hoodie', color: '#93d9b2' },
        bottom: { style: 'jeans', color: '#3d5a8a' },
        shoes: '#e8e4dc',
      },
    },
    balloon: 2,
  },
  {
    definition: {
      id: 'visitor-5',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#e8b48e',
        eyes: '#2b1d2a',
        hair: { style: 'long', color: '#d6ad62' },
        top: { style: 'jacket', color: '#c58cff', inner: '#fff6e0' },
        bottom: { style: 'jeans', color: '#3d5a8a' },
        shoes: '#ffffff',
      },
    },
  },
  {
    definition: {
      id: 'visitor-6',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#a86f4c',
        eyes: '#1d1416',
        hair: { style: 'short', color: '#2a1d1f' },
        top: { style: 'tee', color: '#e2464c' },
        bottom: { style: 'pants', color: '#4a4a55' },
        shoes: '#e8e4dc',
      },
    },
  },
  {
    definition: {
      id: 'visitor-7',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#f3d6c4',
        eyes: '#2b1d2a',
        hair: { style: 'bob', color: '#6b4226' },
        top: { style: 'sweater', color: '#9fd4ff' },
        bottom: { style: 'skirt', color: '#f39ab7' },
        shoes: '#ffffff',
      },
    },
    balloon: 3,
  },
  {
    definition: {
      id: 'visitor-8',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#7a4a33',
        eyes: '#1d1416',
        hair: { style: 'short', color: '#1d1416' },
        top: { style: 'tee', color: '#f4e8d0' },
        bottom: { style: 'shorts', color: '#3f5a46' },
        shoes: '#3b3030',
      },
    },
  },
  {
    definition: {
      id: 'visitor-9',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#c68e65',
        eyes: '#2b1d2a',
        hair: { style: 'long', color: '#1d1416' },
        top: { style: 'tee', color: '#8ee07a' },
        bottom: { style: 'shorts', color: '#f4e8d0' },
        shoes: '#ffffff',
      },
    },
    balloon: 1,
  },
  {
    definition: {
      id: 'visitor-10',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#f1d0b5',
        eyes: '#1d1416',
        hair: { style: 'fluffy', color: '#6b4226' },
        top: { style: 'sweater', color: '#f8d877' },
        bottom: { style: 'pants', color: '#3a3f58' },
        shoes: '#5b4a3e',
      },
    },
  },
  {
    definition: {
      id: 'visitor-11',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#a86f4c',
        eyes: '#2b1d2a',
        hair: { style: 'long', color: '#2a1d1f' },
        top: { style: 'hoodie', color: '#ff9f6b' },
        bottom: { style: 'joggers', color: '#4a4a55' },
        shoes: '#e8e2d0',
      },
    },
  },
  {
    definition: {
      id: 'visitor-12',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#e8b48e',
        eyes: '#1d1416',
        hair: { style: 'short', color: '#b0603a' },
        top: { style: 'tee', color: '#c9a6f2' },
        bottom: { style: 'jeans', color: '#2f3442' },
        shoes: '#ffffff',
      },
    },
    balloon: 4,
  },
  {
    definition: {
      id: 'visitor-13',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#c68e65',
        eyes: '#1d1416',
        hair: { style: 'long', color: '#6b4226' },
        top: { style: 'tee', color: '#5fd6c8' },
        bottom: { style: 'shorts', color: '#3d5a8a' },
        shoes: '#ffffff',
      },
    },
    balloon: 2,
  },
  {
    definition: {
      id: 'visitor-14',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#8d5a3b',
        eyes: '#1d1416',
        hair: { style: 'short', color: '#1d1416' },
        top: { style: 'hoodie', color: '#f4c542' },
        bottom: { style: 'jeans', color: '#2f3442' },
        shoes: '#e8e4dc',
      },
    },
  },
  {
    definition: {
      id: 'visitor-15',
      name: 'Visitor',
      appearance: {
        body: 'female',
        build: 'regular',
        skin: '#f3cfae',
        eyes: '#1d1416',
        hair: { style: 'fluffy', color: '#d9a066' },
        top: { style: 'sweater', color: '#e2464c' },
        bottom: { style: 'jeans', color: '#5b6fc4' },
        shoes: '#f4ead8',
      },
    },
  },
  {
    definition: {
      id: 'visitor-16',
      name: 'Visitor',
      appearance: {
        body: 'male',
        build: 'regular',
        skin: '#f1d0b5',
        eyes: '#1d1416',
        hair: { style: 'fluffy', color: '#3a2a22' },
        top: { style: 'tee', color: '#7c6cff' },
        bottom: { style: 'shorts', color: '#c9b48a' },
        shoes: '#3b3030',
      },
    },
    balloon: 0,
  },
];
