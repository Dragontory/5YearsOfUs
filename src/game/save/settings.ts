/**
 * Player preferences, stored in the save. Missing values fall back to the defaults
 * silently (older saves have none); invalid values are reported and replaced.
 */

export const TEXT_SPEEDS = ['slow', 'normal', 'fast', 'instant'] as const;
export type TextSpeed = (typeof TEXT_SPEEDS)[number];

/** For options that can follow the device ("auto") or be forced on or off. */
export const AUTO_ON_OFF = ['auto', 'on', 'off'] as const;
export type AutoOnOff = (typeof AUTO_ON_OFF)[number];

/** Volumes go from 0 (silent) to this, in whole steps. */
export const VOLUME_STEPS = 10;

export interface Settings {
  /** 0 to VOLUME_STEPS. Used once there is music (Iteration 20). */
  readonly musicVolume: number;
  /** 0 to VOLUME_STEPS. Used once there are sound effects (Iteration 20). */
  readonly soundVolume: number;
  readonly muted: boolean;
  readonly textSpeed: TextSpeed;
  /** "auto" follows the device's reduced-motion setting. */
  readonly reducedMotion: AutoOnOff;
  /** "auto" shows them on touch screens. */
  readonly touchControls: AutoOnOff;
  /** Faint arrows on the ground toward the next place, once its way is open. */
  readonly wayTrail: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  musicVolume: 7,
  soundVolume: 7,
  muted: false,
  textSpeed: 'normal',
  reducedMotion: 'auto',
  touchControls: 'auto',
  wayTrail: true,
};

/** How much faster or slower than the game's base text speed each choice is (0: instant). */
export const TEXT_SPEED_FACTORS: Readonly<Record<TextSpeed, number>> = {
  slow: 0.6,
  normal: 1,
  fast: 2,
  instant: 0,
};

export function sanitizeSettings(raw: unknown): { settings: Settings; problems: string[] } {
  const problems: string[] = [];
  if (raw === undefined) return { settings: DEFAULT_SETTINGS, problems };
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { settings: DEFAULT_SETTINGS, problems: ['"settings" is not an object.'] };
  }
  const value = raw as Record<string, unknown>;

  const volume = (key: 'musicVolume' | 'soundVolume'): number => {
    const v = value[key];
    if (v === undefined) return DEFAULT_SETTINGS[key];
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= VOLUME_STEPS) return v;
    problems.push(`Setting "${key}" is invalid.`);
    return DEFAULT_SETTINGS[key];
  };
  const choice = <T extends string>(key: keyof Settings, options: readonly T[], fallback: T): T => {
    const v = value[key];
    if (v === undefined) return fallback;
    if (typeof v === 'string' && (options as readonly string[]).includes(v)) return v as T;
    problems.push(`Setting "${key}" is invalid.`);
    return fallback;
  };
  const onOff = (key: 'muted' | 'wayTrail'): boolean => {
    const v = value[key];
    if (typeof v === 'boolean') return v;
    if (v !== undefined) problems.push(`Setting "${key}" is invalid.`);
    return DEFAULT_SETTINGS[key];
  };

  return {
    settings: {
      musicVolume: volume('musicVolume'),
      soundVolume: volume('soundVolume'),
      muted: onOff('muted'),
      textSpeed: choice('textSpeed', TEXT_SPEEDS, DEFAULT_SETTINGS.textSpeed),
      reducedMotion: choice('reducedMotion', AUTO_ON_OFF, DEFAULT_SETTINGS.reducedMotion),
      touchControls: choice('touchControls', AUTO_ON_OFF, DEFAULT_SETTINGS.touchControls),
      wayTrail: onOff('wayTrail'),
    },
    problems,
  };
}
