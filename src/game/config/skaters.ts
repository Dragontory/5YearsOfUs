import type { CharacterDefinition } from '../characters/types';

/**
 * People skating around the rink in the background: generic passers-by drawn with the
 * same character parts as everyone else. Not personal content, so they live in code.
 * A map asks for up to MAX_SKATERS of them (maps/mapTypes.ts).
 */
export const BACKGROUND_SKATERS: readonly CharacterDefinition[] = [
  {
    id: 'skater-1',
    name: 'Skater',
    appearance: {
      body: 'female',
      build: 'regular',
      skin: '#e8b48e',
      eyes: '#2b1d2a',
      hair: { style: 'bob', color: '#6b4226' },
      top: { style: 'sweater', color: '#4f9a94' },
      bottom: { style: 'pants', color: '#3a3f58' },
      shoes: '#4a3a3a',
    },
  },
  {
    id: 'skater-2',
    name: 'Skater',
    appearance: {
      body: 'male',
      build: 'regular',
      skin: '#f1d0b5',
      eyes: '#2b1d2a',
      hair: { style: 'short', color: '#d6ad62' },
      top: { style: 'jacket', color: '#3f7a4a', inner: '#e8e2d0' },
      bottom: { style: 'jeans', color: '#3d5a8a' },
      shoes: '#3b3030',
      skates: '#2e2f38',
    },
  },
  {
    id: 'skater-3',
    name: 'Skater',
    appearance: {
      body: 'female',
      build: 'regular',
      skin: '#a86f4c',
      eyes: '#2b1d2a',
      hair: { style: 'long', color: '#2a1d1f' },
      top: { style: 'hoodie', color: '#8a6bbf' },
      bottom: { style: 'joggers', color: '#4a4a55' },
      shoes: '#3b3030',
    },
  },
  {
    id: 'skater-4',
    name: 'Skater',
    appearance: {
      body: 'male',
      build: 'regular',
      skin: '#c98e66',
      eyes: '#2b1d2a',
      hair: { style: 'fluffy', color: '#2f2530' },
      top: { style: 'sweater', color: '#d9a23e' },
      bottom: { style: 'pants', color: '#5b4a3e' },
      shoes: '#3b3030',
      skates: '#4a3a33',
    },
  },
  {
    id: 'skater-5',
    name: 'Skater',
    appearance: {
      body: 'female',
      build: 'regular',
      skin: '#f3cfae',
      eyes: '#2b1d2a',
      hair: { style: 'short', color: '#b0603a' },
      top: { style: 'jacket', color: '#5b6fc4', inner: '#f4ead8' },
      bottom: { style: 'skirt', color: '#3a3346' },
      shoes: '#3b3030',
    },
  },
  {
    id: 'skater-6',
    name: 'Skater',
    appearance: {
      body: 'male',
      build: 'regular',
      skin: '#7a4f36',
      eyes: '#1d1416',
      hair: { style: 'short', color: '#1d1416' },
      top: { style: 'hoodie', color: '#c94f5a' },
      bottom: { style: 'joggers', color: '#2f3442' },
      shoes: '#3b3030',
      skates: '#2e2f38',
    },
  },
];
