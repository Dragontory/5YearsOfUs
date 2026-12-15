import type { CharacterDefinition } from '../characters/types';

/**
 * ✏️ CHARACTER CONFIGURATION — safe to edit.
 *
 * Change names, hairstyles, clothing styles and colors here; no game logic needs to
 * change. Preview every pose and animation with the dev character viewer:
 * `npm run dev`, then open http://localhost:5173/dev/characters.html
 *
 * Options:
 *   body:          'female' (26 px tall) | 'male' (28 px tall, broader shoulders)
 *   hair.style:    'long' | 'bob' | 'short' | 'fluffy'
 *   top.style:     'sweater' (long sleeves) | 'tee' (short sleeves)
 *   bottom.style:  'pants' | 'skirt' | 'shorts'
 *   colors:        any hex color, e.g. '#e98ea4'. Shadows/highlights are automatic.
 *
 * Dialogue portraits are drawn from the same settings, with expressions 'neutral',
 * 'happy', 'blush', 'surprised', 'sad' and 'thinking' (see the dev character viewer).
 * To use hand-made portrait images instead, add for example
 *   portraits: { neutral: 'content/portraits/her-neutral.png', happy: '…' }
 * (paths inside public/; missing expressions fall back to neutral, then to the
 * generated portrait).
 *
 * In Iteration 5 these settings move to public/content/characters.json.
 */
export const CHARACTERS = {
  /** The main playable character. */
  her: {
    id: 'her',
    name: '[HER NAME]',
    appearance: {
      body: 'female',
      skin: '#f3cfae',
      eyes: '#2b1d2a',
      hair: { style: 'long', color: '#3b2c3e' },
      top: { style: 'sweater', color: '#ee9fb3' },
      bottom: { style: 'skirt', color: '#6f7fbf' },
      shoes: '#6b4a48',
    },
  },
  /** The companion who appears throughout the adventure. */
  him: {
    id: 'him',
    name: '[HIS NAME]',
    appearance: {
      body: 'male',
      skin: '#eec7a2',
      eyes: '#2b1d2a',
      hair: { style: 'fluffy', color: '#352a36' },
      top: { style: 'tee', color: '#86b3d9' },
      bottom: { style: 'pants', color: '#4d5370' },
      shoes: '#e9e2d8',
    },
  },
} as const satisfies Record<string, CharacterDefinition>;

export type CharacterId = keyof typeof CHARACTERS;

export const PLAYER_CHARACTER: CharacterId = 'her';
export const COMPANION_CHARACTER: CharacterId = 'him';
