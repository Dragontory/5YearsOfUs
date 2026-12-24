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

  /** Collision box around the feet: top-down games collide at the feet, not the head. */
  feetBody: { width: 10, height: 6 },

  /**
   * The slowest frame rate the game keeps real time at. A longer frame counts as this
   * long (the game slows down instead), so no step is ever long enough to pass through
   * the thinnest post, even skating (see tests/movement.test.ts).
   */
  minFps: 15,

  /** Dialogue typewriter speed in characters per second (0 shows text instantly). */
  textSpeed: 45,
} as const;
