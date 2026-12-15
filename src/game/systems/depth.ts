/**
 * Draw order. Anything standing in the world (characters, trees, fences) uses the y of
 * its base as its depth, so whoever is lower on screen is drawn in front. That is what
 * lets characters walk behind a tree trunk and then in front of it.
 */
export const Depth = {
  Ground: -100_000,
  /** Soft ground shadows: above the ground, below everything standing on it. */
  Shadows: -50_000,
  /** World objects and characters: depth = base y (0 … map height). */
  /** Things that must cover the world, such as weather or a fade. */
  Overhead: 100_000,
} as const;
