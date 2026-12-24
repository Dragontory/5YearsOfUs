/** Keys of the procedurally painted textures (see proceduralTextures.ts). */
export const TextureKeys = {
  Tree: 'sandbox-tree',
  Bush: 'sandbox-bush',
  Rock: 'sandbox-rock',
  Fence: 'sandbox-fence',
  Sign: 'sandbox-sign',
  MemoryBoard: 'memory-board',
  Sparkle: 'fx-sparkle',
  /** Points the way out at an open exit (drawn pointing right). */
  ExitArrow: 'exit-arrow',
  ShadowCharacter: 'shadow-character',
  ShadowSmall: 'shadow-small',
  ShadowLarge: 'shadow-large',
  /** Tennis rally (see tennisArt.ts). */
  RacketHer: 'tennis-racket-her',
  RacketHim: 'tennis-racket-him',
  TennisBall: 'tennis-ball',
  BallShadow: 'tennis-ball-shadow',
  Mote: 'fx-mote',
  /** A little heart floating up (skating together). */
  Heart: 'fx-heart',
  /** The park's birds, ducks and falling leaves: sheets of frames (see wildlifeArt.ts). */
  Birds: 'park-birds',
  Squirrel: 'campus-squirrel',
  Ducks: 'park-ducks',
  Leaf: 'fx-leaf',
  /** A firefly's glow (chapter 4's summer evening). */
  Firefly: 'fx-firefly',
  /** A glint of light on a pond or pool. */
  WaterGlint: 'fx-water-glint',
  /** A soft round light, tinted and stretched for each lantern's glow. */
  LightGlow: 'fx-light-glow',
  /** A wisp of steam (or, grey, of smoke) rising from food (chapter 10). */
  Steam: 'fx-steam',
  Smoke: 'fx-smoke',
  /** The hidden stars and the secret (see secretArt.ts). */
  HiddenStar: 'secret-star',
  /** One step of the stair of light (two tiles wide). */
  StarStep: 'secret-star-step',
  SocketStar: 'secret-socket-star',
  BrightStar: 'secret-bright-star',
  SecretGate: 'secret-gate',
  SecretGateOpen: 'secret-gate-open',
  /** The kitten that follows her: a sheet of frames. */
  Kitten: 'pet-kitten',
  /** The trail to the next place: a chevron in eight directions (see trailArt.ts). */
  Trail: 'fx-trail',
} as const;
