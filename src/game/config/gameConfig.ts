import type { ScalingOptions } from '../utils/scaling';

/**
 * Central code-level settings.
 *
 * Personal content (the title, names, dialogue, photos, letters) never lives here: it
 * is in JSON files under `public/content/` (see CONTENT_GUIDE.md).
 */
export const GAME_CONFIG = {
  /**
   * Logical resolution in game pixels. 480×270 is 16:9 and scales to exactly
   * ×4 on a 1080p screen and ×8 on 4K.
   */
  width: 480,
  height: 270,

  /** Every map, collision box and sprite grid is built on this tile size. */
  tileSize: 16,

  backgroundColor: '#1b1424',

  /** See `ScalingMode` in utils/scaling.ts for what each mode does. */
  scaling: { mode: 'auto', minIntegerFill: 0.8 } satisfies ScalingOptions,

  /** Walking speed in game pixels per second (5 tiles/s). */
  playerSpeed: 80,

  /** Dialogue typewriter speed in characters per second (0 shows text instantly). */
  textSpeed: 45,
} as const;
