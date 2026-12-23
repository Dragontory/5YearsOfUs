import { FACINGS, type Facing } from '../utils/facing';
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from './settings';

/**
 * Everything the game remembers between visits. Stored as JSON in localStorage.
 * Holds only progress through the content you provide, never anything about the player.
 *
 * When the shape changes, bump SAVE_VERSION and add a migration (see migrations.ts), so
 * existing saves carry over.
 */
export const SAVE_VERSION = 4;

export interface SavedPosition {
  /** Feet position in world pixels. */
  readonly x: number;
  readonly y: number;
  readonly facing: Facing;
}

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  /** Location id where the player is (chapters only; the sandbox is never saved). */
  readonly location: string;
  /** Where the player stood in `location`, if known. */
  readonly position?: SavedPosition;
  /** Location ids visited at least once (their intro has been shown). */
  readonly visited: readonly string[];
  /** Location ids of completed chapters. Chapter n is unlocked when n − 1 is completed. */
  readonly completedChapters: readonly string[];
  /** How many times each interaction was completed, by "location/interaction". */
  readonly interactions: Readonly<Record<string, number>>;
  /** Collected memories ("location/interaction"), in the order they were found. */
  readonly memories: readonly string[];
  /** Hidden stars found, by id, in the order they were found. */
  readonly stars: readonly string[];
  /**
   * The secret path in the garden has been revealed (all five stars and the main
   * ending), version 4 and later. From then on it stays open.
   */
  readonly secretPath: boolean;
  /** Animals spotted ("location/animal", e.g. "zoo/giraffe"), version 3 and later. */
  readonly spotted: readonly string[];
  /** Endings seen (Iterations 18 and 19). */
  readonly endings: { readonly main: boolean; readonly secret: boolean };
  /** Player preferences (version 2 and later). */
  readonly settings: Settings;
  /** When this was saved (ISO time), for display and debugging. */
  readonly savedAt: string;
}

export function emptySave(firstLocation: string, settings: Settings = DEFAULT_SETTINGS): SaveData {
  return {
    version: SAVE_VERSION,
    location: firstLocation,
    visited: [],
    completedChapters: [],
    interactions: {},
    memories: [],
    stars: [],
    secretPath: false,
    spotted: [],
    endings: { main: false, secret: false },
    settings,
    savedAt: new Date(0).toISOString(),
  };
}

export interface Sanitized {
  readonly save: SaveData;
  /** What had to be repaired (empty when the save was fine). */
  readonly problems: readonly string[];
}

/**
 * Turns whatever was stored into a valid save, keeping every part that is still
 * usable. A damaged save loses only its damaged parts, never the whole adventure.
 */
export function sanitizeSave(raw: unknown, firstLocation: string): Sanitized {
  const problems: string[] = [];
  const empty = emptySave(firstLocation);
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { save: empty, problems: ['The save is not an object.'] };
  }
  const value = raw as Record<string, unknown>;

  const strings = (key: string): string[] => {
    const list = value[key];
    if (list === undefined) return [];
    if (!Array.isArray(list)) {
      problems.push(`"${key}" is not a list.`);
      return [];
    }
    const kept = list.filter((item): item is string => typeof item === 'string' && item !== '');
    if (kept.length !== list.length) problems.push(`"${key}" had invalid entries.`);
    return [...new Set(kept)];
  };

  const location =
    typeof value.location === 'string' && value.location !== '' ? value.location : undefined;
  if (location === undefined) problems.push('"location" is missing.');

  const interactions: Record<string, number> = {};
  if (
    typeof value.interactions === 'object' &&
    value.interactions !== null &&
    !Array.isArray(value.interactions)
  ) {
    for (const [key, count] of Object.entries(value.interactions as Record<string, unknown>)) {
      if (typeof count === 'number' && Number.isInteger(count) && count > 0)
        interactions[key] = count;
      else problems.push(`Interaction count "${key}" is invalid.`);
    }
  } else if (value.interactions !== undefined) {
    problems.push('"interactions" is not an object.');
  }

  const endings = value.endings as Record<string, unknown> | undefined;
  const position = sanitizePosition(value.position);
  const settings = sanitizeSettings(value.settings);
  problems.push(...settings.problems);
  if (value.position !== undefined && !position) problems.push('"position" is invalid.');

  const save: SaveData = {
    version: SAVE_VERSION,
    location: location ?? empty.location,
    ...(position && location !== undefined ? { position } : {}),
    visited: strings('visited'),
    completedChapters: strings('completedChapters'),
    interactions,
    memories: strings('memories'),
    stars: strings('stars'),
    secretPath: value.secretPath === true,
    spotted: strings('spotted'),
    endings: { main: endings?.main === true, secret: endings?.secret === true },
    settings: settings.settings,
    savedAt: typeof value.savedAt === 'string' ? value.savedAt : empty.savedAt,
  };
  return { save, problems };
}

function sanitizePosition(value: unknown): SavedPosition | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { x, y, facing } = value as Record<string, unknown>;
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    return undefined;
  }
  if (typeof facing !== 'string' || !(FACINGS as readonly string[]).includes(facing))
    return undefined;
  return { x, y, facing: facing as Facing };
}
