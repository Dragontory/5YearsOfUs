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
    skin: '#f3cfae',
    eyes: '#2b1d2a',
    hair: { style: 'long', color: '#3b2c3e' },
    top: { style: 'sweater', color: '#ee9fb3' },
    bottom: { style: 'skirt', color: '#6f7fbf' },
    shoes: '#6b4a48',
  },
};

const HIM: CharacterDefinition = {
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
};

export const DEFAULT_CHARACTERS: Readonly<Record<string, CharacterDefinition>> & {
  readonly her: CharacterDefinition;
  readonly him: CharacterDefinition;
} = { her: HER, him: HIM };
