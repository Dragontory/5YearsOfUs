/** Keys for values shared through Phaser's game-wide registry. */
export const RegistryKeys = {
  /** Shared GameServices (see services.ts). */
  Services: 'services',
  /** One-line status text from the active scene, shown by the dev overlay. */
  DebugStatus: 'debug.status',
} as const;
