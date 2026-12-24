import { describe, expect, it } from 'vitest';
import { parseHexColor } from '../src/game/art/pixelBuffer';
import { migrateSave } from '../src/game/save/migrations';
import { emptySave, sanitizeSave, SAVE_VERSION } from '../src/game/save/saveData';
import { SaveStore, SAVE_KEY, type StorageLike } from '../src/game/save/SaveStore';
import { DEFAULT_SETTINGS, sanitizeSettings, TEXT_SPEED_FACTORS } from '../src/game/save/settings';
import { menuKeyFor } from '../src/game/ui/menu/menuKeys';

describe('settings', () => {
  it('uses the defaults for anything missing, without complaint', () => {
    expect(sanitizeSettings(undefined)).toEqual({ settings: DEFAULT_SETTINGS, problems: [] });
    expect(sanitizeSettings({ textSpeed: 'fast' })).toEqual({
      settings: { ...DEFAULT_SETTINGS, textSpeed: 'fast' },
      problems: [],
    });
  });

  it('replaces invalid values and reports them', () => {
    const { settings, problems } = sanitizeSettings({
      musicVolume: 11,
      soundVolume: 2.5,
      muted: 'yes',
      textSpeed: 'ludicrous',
      reducedMotion: 'on',
      touchControls: 'off',
    });
    expect(settings).toEqual({ ...DEFAULT_SETTINGS, reducedMotion: 'on', touchControls: 'off' });
    expect(problems).toHaveLength(4);
    expect(sanitizeSettings('loud').problems).toEqual(['"settings" is not an object.']);
  });

  it('keeps volumes at both ends of the scale', () => {
    expect(sanitizeSettings({ musicVolume: 0, soundVolume: 10 }).settings).toMatchObject({
      musicVolume: 0,
      soundVolume: 10,
    });
  });

  it('has a speed for every text speed choice, instant being 0', () => {
    expect(TEXT_SPEED_FACTORS).toEqual({ slow: 0.6, normal: 1, fast: 2, instant: 0 });
  });
});

describe('save versions 2 and 3', () => {
  const version1 = {
    version: 1,
    location: 'zoo',
    visited: ['mvrc', 'zoo'],
    completedChapters: ['mvrc'],
    interactions: { 'mvrc/a': 1 },
    memories: ['mvrc/a'],
    stars: [],
    endings: { main: false, secret: false },
    savedAt: '2026-12-15T00:00:00.000Z',
  };

  it('upgrades version 1 saves with default settings and nothing spotted', () => {
    const migrated = migrateSave(version1);
    expect(migrated).toMatchObject({ ok: true, from: 1 });
    const { save, problems } = sanitizeSave(migrated.save, 'mvrc');
    expect(problems).toEqual([]);
    expect(save).toEqual({
      ...version1,
      version: SAVE_VERSION,
      settings: DEFAULT_SETTINGS,
      spotted: [],
      secretPath: false,
    });
  });

  it('upgrades version 2 saves, keeping their settings, with nothing spotted', () => {
    const version2 = { ...version1, version: 2, settings: { textSpeed: 'fast' } };
    const migrated = migrateSave(version2);
    expect(migrated).toMatchObject({ ok: true, from: 2 });
    const { save, problems } = sanitizeSave(migrated.save, 'mvrc');
    expect(problems).toEqual([]);
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.spotted).toEqual([]);
    expect(save.settings.textSpeed).toBe('fast');
    expect(save.memories).toEqual(['mvrc/a']);
  });

  it('keeps the animals spotted (and drops anything that is not a name)', () => {
    const version3 = { ...version1, version: 3, settings: {}, spotted: ['zoo/giraffe', 7] };
    const { save } = sanitizeSave(migrateSave(version3).save, 'mvrc');
    expect(save.spotted).toEqual(['zoo/giraffe']);
  });

  it('loads a stored version 1 save without notes or a backup', () => {
    const items = new Map([[SAVE_KEY, JSON.stringify(version1)]]);
    const storage: StorageLike = {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => void items.set(key, value),
      removeItem: (key) => void items.delete(key),
    };
    const { save, notes } = new SaveStore(storage).load('mvrc');
    expect(notes).toEqual([]);
    expect(save.memories).toEqual(['mvrc/a']);
    expect(save.settings).toEqual(DEFAULT_SETTINGS);
    expect(items.size).toBe(1);
  });

  it('starts new saves with the default settings', () => {
    expect(emptySave('mvrc').settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe('menu keys', () => {
  const press = (
    key: string,
    modifiers: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey', boolean>> = {},
  ) => menuKeyFor({ key, altKey: false, ctrlKey: false, metaKey: false, ...modifiers });

  it('uses the game keys', () => {
    expect(['ArrowUp', 'w', 'W'].map((key) => press(key))).toEqual(['up', 'up', 'up']);
    expect(['ArrowDown', 's'].map((key) => press(key))).toEqual(['down', 'down']);
    expect(['ArrowLeft', 'a', 'ArrowRight', 'D'].map((key) => press(key))).toEqual([
      'left',
      'left',
      'right',
      'right',
    ]);
    expect(['Enter', ' ', 'e'].map((key) => press(key))).toEqual(['confirm', 'confirm', 'confirm']);
    expect(press('Escape')).toBe('back');
    expect(['z', 'Z', 'h', 'H'].map((key) => press(key))).toEqual(['zoom', 'zoom', 'hint', 'hint']);
  });

  it('leaves other keys and shortcuts alone', () => {
    expect(press('Tab')).toBeNull();
    expect(press('r')).toBeNull();
    expect(press('w', { ctrlKey: true })).toBeNull();
    expect(press('Enter', { altKey: true })).toBeNull();
  });
});

describe('parseHexColor', () => {
  it('reads short, long and translucent hex colors', () => {
    expect(parseHexColor('#fff')).toEqual([255, 255, 255, 255]);
    expect(parseHexColor('#3b2c3e')).toEqual([59, 44, 62, 255]);
    expect(parseHexColor('#00000080')).toEqual([0, 0, 0, 128]);
    expect(parseHexColor('rgba(0, 0, 0, 0.5)')).toBeNull();
  });
});
