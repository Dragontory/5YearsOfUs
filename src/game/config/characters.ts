import type { CharacterDefinition } from '../characters/types';

/**
 * Built-in FALLBACK characters, used only when `public/content/characters.json` is
 * missing or has a mistake in it. To change names, looks or portraits, edit that JSON
 * file instead (see CONTENT_GUIDE.md); nothing here needs to change.
 */

/** Ids of the two main characters. Content files refer to them as speakers. */
export const PLAYER_CHARACTER = 'her';
export const COMPANION_CHARACTER = 'him';
export const REQUIRED_CHARACTER_IDS = [PLAYER_CHARACTER, COMPANION_CHARACTER] as const;

const HER: CharacterDefinition = {
  id: 'her',
  name: '[HER NAME]',
  appearance: {
    body: 'female',
    build: 'regular',
    skin: '#f3cfae',
    eyes: '#2b1d2a',
    hair: { style: 'long', color: '#3b2c3e' },
    top: { style: 'jacket', color: '#c9433f', inner: '#f4ead8' },
    bottom: { style: 'jeans', color: '#4f6fa6' },
    shoes: '#5e4144',
    skates: '#f2ede4',
  },
};

const HIM: CharacterDefinition = {
  id: 'him',
  name: '[HIS NAME]',
  appearance: {
    body: 'male',
    build: 'muscular',
    skin: '#eec7a2',
    eyes: '#2b1d2a',
    hair: { style: 'fluffy', color: '#352a36' },
    top: { style: 'hoodie', color: '#ee8fb1' },
    bottom: { style: 'joggers', color: '#2c2a31' },
    shoes: '#e9e2d8',
    skates: '#4a5d82',
  },
};

export const DEFAULT_CHARACTERS: Readonly<Record<string, CharacterDefinition>> & {
  readonly her: CharacterDefinition;
  readonly him: CharacterDefinition;
} = { her: HER, him: HIM };
