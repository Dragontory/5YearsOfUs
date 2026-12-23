import { SAVE_VERSION } from './saveData';

/**
 * Upgrades older saves step by step. `MIGRATIONS[n]` turns a version-n save into a
 * version n + 1 save. When SaveData changes shape, bump SAVE_VERSION and add the step
 * from the previous version here; never edit an existing step.
 */
export type Migration = (save: Record<string, unknown>) => Record<string, unknown>;

export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // Version 2 adds the player's settings. Missing values become the defaults.
  1: (save) => ({ ...save, version: 2, settings: {} }),
  // Version 3 adds the animals spotted at the zoo. None yet.
  2: (save) => ({ ...save, version: 3, spotted: [] }),
  // Version 4 remembers whether the garden's secret path has been revealed. Not yet.
  3: (save) => ({ ...save, version: 4, secretPath: false }),
};

export type MigrationResult =
  | { readonly ok: true; readonly save: Record<string, unknown>; readonly from: number }
  | { readonly ok: false; readonly reason: string; readonly save: Record<string, unknown> };

/** Applies every migration from the save's version up to SAVE_VERSION. */
export function migrateSave(
  raw: Record<string, unknown>,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  target: number = SAVE_VERSION,
): MigrationResult {
  const from = raw.version;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) {
    return { ok: false, reason: 'The save has no valid version number.', save: raw };
  }
  if (from > target) {
    return {
      ok: false,
      reason: `The save is from a newer version of the game (${from} > ${target}).`,
      save: raw,
    };
  }
  let save = raw;
  for (let version = from; version < target; version++) {
    const step = migrations[version];
    if (!step) {
      return { ok: false, reason: `No way to upgrade a version ${version} save.`, save };
    }
    save = step(save);
  }
  return { ok: true, save, from };
}
