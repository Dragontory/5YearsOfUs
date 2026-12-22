import type { ArmPose, BodyType, Build, LegPose, View } from '../types';
import { mirrorRows, repeatRow } from './gridTransforms';

/**
 * Body part grids (16 columns wide), placed at fixed rows of a 16×32 frame so that the
 * feet always rest on the bottom row.
 *
 * Heights: female 26 px, male 28 px (5'6" vs 5'10" ≈ 66:70 ≈ 26:28).
 * The torso grid's last row holds only the hands' bottom outline and overlaps the
 * first leg row.
 */
export interface BodyArt {
  /** Frame row where the head starts (hair adds one row above). */
  readonly headTop: number;
  readonly torsoTop: number;
  readonly legsTop: number;
  readonly torso: Readonly<Record<View, Readonly<Record<ArmPose, readonly string[]>>>>;
  readonly legs: Readonly<Record<View, Readonly<Record<LegPose, readonly string[]>>>>;
  /** Drawn over the hips when the bottom style is a skirt; placed at `legsTop`. */
  readonly skirt: Readonly<Record<View, readonly string[]>>;
  /**
   * Sitting on the ground: what shows below the upper body, which comes down by as many
   * rows as these are shorter than the standing legs. From behind, only the seat shows
   * (the legs are stretched out ahead); from the front, the legs come toward you,
   * foreshortened; from the side, they stretch out in front.
   */
  readonly sit: Readonly<Record<View, readonly string[]>>;
}

// ── Female ──────────────────────────────────────────────────────────────────

const FEMALE_TORSO_FRONT = [
  '......oSSo......',
  '....ootTTtoo....',
  '...oattttttao...',
  '..oaAttttttAao..',
  '..ofFttttttFfo..',
  '..ofFttttttFfo..',
  '..osSttttttSso..',
  '...oo......oo...',
];

/** Left hand swung back (raised a pixel); swingB is the mirror. */
const FEMALE_TORSO_FRONT_SWING = [
  '......oSSo......',
  '....ootTTtoo....',
  '...oattttttao...',
  '..oaAttttttAao..',
  '..ofFttttttFfo..',
  '..osSttttttFfo..',
  '...oottttttSso..',
  '...........oo...',
];

const FEMALE_LEGS_FRONT = [
  '....oppppppo....',
  '....oppPPppo....',
  '....oppooppo....',
  '....olloollo....',
  '....olloollo....',
  '...oxxxooxxxo...',
  '....ooo..ooo....',
];

/** Left foot lifted mid-stride; stepB is the mirror. */
const FEMALE_LEGS_FRONT_STEP = [
  '....oppppppo....',
  '....oppPPppo....',
  '....oppooppo....',
  '....olloollo....',
  '...oxxxoollo....',
  '....ooo.oxxxo...',
  '.........ooo....',
];

const FEMALE_SKIRT_FRONT = [
  '....okkkkkko....',
  '...okkKkkKkko...',
  '..okKkkKKkkKko..',
  '..oooooooooooo..',
];

// Side view faces right.
const FEMALE_TORSO_SIDE = [
  '......oSSo......',
  '.....ottTTo.....',
  '....ottaAtto....',
  '....oTtaAtto....',
  '....oTtfFtto....',
  '....oTtfFtto....',
  '....oTtsStto....',
  '.......oo.......',
];

/** Near arm swung forward. */
const FEMALE_TORSO_SIDE_FORWARD = [
  '......oSSo......',
  '.....ottTTo.....',
  '....ottaAtto....',
  '....oTttaAto....',
  '....oTtttfFo....',
  '....oTttttsSo...',
  '....oTttttoo....',
  '................',
];

/** Near arm swung back. */
const FEMALE_TORSO_SIDE_BACK = [
  '......oSSo......',
  '.....ottTTo.....',
  '....ottaAtto....',
  '....oTaAttto....',
  '....ofFtttto....',
  '...osSttttto....',
  '....oottttto....',
  '................',
];

const FEMALE_LEGS_SIDE = [
  '.....oppppo.....',
  '.....oppppo.....',
  '.....oLlllo.....',
  '.....oLlllo.....',
  '.....oLlllo.....',
  '.....oXxxxxo....',
  '.....oooooo.....',
];

/** Near (light) leg forward, far (shaded) leg back. */
const FEMALE_LEGS_SIDE_NEAR_FORWARD = [
  '.....oppppo.....',
  '....oPPppppo....',
  '....oLLo.ollo...',
  '...oLLo...ollo..',
  '...oLLo...ollo..',
  '...oXXXo..oxxxo.',
  '...ooooo..ooooo.',
];

/** Near (light) leg back, far (shaded) leg forward. */
const FEMALE_LEGS_SIDE_NEAR_BACK = [
  '.....oppppo.....',
  '....oppppPPo....',
  '....ollo.oLLo...',
  '...ollo...oLLo..',
  '...ollo...oLLo..',
  '...oxxxo..oXXXo.',
  '...ooooo..ooooo.',
];

const FEMALE_SKIRT_SIDE = [
  '.....okkkko.....',
  '....okkkkKko....',
  '...okkkkkKkko...',
  '...oooooooooo...',
];

const FEMALE_SIT_BACK = ['....oppppppo....', '...oPppppppPo...', '...oooooooooo...'];

const FEMALE_SIT_FRONT = [
  '....oppppppo....',
  '....olloollo....',
  '...oxxxooxxxo...',
  '....ooo..ooo....',
];

/** Facing right: the legs stretched out in front, toes up. */
const SIT_SIDE = ['.....oppppo..oo.', '....oPppppooooxo', '....oPpppplllxxo', '....ooooooooooo.'];

const FEMALE_FRONT_TORSO = {
  stand: FEMALE_TORSO_FRONT,
  swingA: FEMALE_TORSO_FRONT_SWING,
  swingB: mirrorRows(FEMALE_TORSO_FRONT_SWING),
};

const FEMALE_FRONT_LEGS = {
  stand: FEMALE_LEGS_FRONT,
  stepA: FEMALE_LEGS_FRONT_STEP,
  stepB: mirrorRows(FEMALE_LEGS_FRONT_STEP),
};

// In the side view, swingA (arm forward) pairs with stepB, swingB (arm back) with stepA,
// so arms and legs always move in opposition.
const FEMALE_SIDE_TORSO = {
  stand: FEMALE_TORSO_SIDE,
  swingA: FEMALE_TORSO_SIDE_FORWARD,
  swingB: FEMALE_TORSO_SIDE_BACK,
};

const FEMALE_SIDE_LEGS = {
  stand: FEMALE_LEGS_SIDE,
  stepA: FEMALE_LEGS_SIDE_NEAR_FORWARD,
  stepB: FEMALE_LEGS_SIDE_NEAR_BACK,
};

const FEMALE: BodyArt = {
  headTop: 6,
  torsoTop: 18,
  legsTop: 25,
  // From behind, clothes read the same as from the front at this size.
  torso: { front: FEMALE_FRONT_TORSO, back: FEMALE_FRONT_TORSO, side: FEMALE_SIDE_TORSO },
  legs: { front: FEMALE_FRONT_LEGS, back: FEMALE_FRONT_LEGS, side: FEMALE_SIDE_LEGS },
  skirt: { front: FEMALE_SKIRT_FRONT, back: FEMALE_SKIRT_FRONT, side: FEMALE_SKIRT_SIDE },
  sit: { front: FEMALE_SIT_FRONT, back: FEMALE_SIT_BACK, side: SIT_SIDE },
};

// ── Male: 2 px taller, broader shoulders ────────────────────────────────────

const MALE_TORSO_FRONT = [
  '......oSSo......',
  '...oootTTtooo...',
  '..oaattttttaao..',
  '.oaAttttttttAao.',
  '.oaAttttttttAao.',
  '.ofFttttttttFfo.',
  '.ofFttttttttFfo.',
  '.osSttttttttSso.',
  '..oo........oo..',
];

const MALE_TORSO_FRONT_SWING = [
  '......oSSo......',
  '...oootTTtooo...',
  '..oaattttttaao..',
  '.oaAttttttttAao.',
  '.oaAttttttttAao.',
  '.ofFttttttttFfo.',
  '.osSttttttttFfo.',
  '..oottttttttSso.',
  '............oo..',
];

const MALE_LEGS_FRONT = [
  '...oppppppppo...',
  '...opppPPpppo...',
  '...opppoopppo...',
  '...ollloolllo...',
  '...ollloolllo...',
  '...ollloolllo...',
  '..oxxxxooxxxxo..',
  '...oooo..oooo...',
];

const MALE_LEGS_FRONT_STEP = [
  '...oppppppppo...',
  '...opppPPpppo...',
  '...opppoopppo...',
  '...ollloolllo...',
  '...ollloolllo...',
  '..oxxxxoolllo...',
  '...oooo.oxxxxo..',
  '.........oooo...',
];

const MALE_SKIRT_FRONT = [
  '...okkkkkkkko...',
  '..okkKkkkkKkko..',
  '.okKkkKkkKkkKko.',
  '.oooooooooooooo.',
];

const MALE_SIT_BACK = ['...oppppppppo...', '..oPppppppppPo..', '..oooooooooooo..'];

const MALE_SIT_FRONT = [
  '...oppppppppo...',
  '...ollloolllo...',
  '..oxxxxooxxxxo..',
  '...oooo..oooo...',
];

const MALE_FRONT_TORSO = {
  stand: MALE_TORSO_FRONT,
  swingA: MALE_TORSO_FRONT_SWING,
  swingB: mirrorRows(MALE_TORSO_FRONT_SWING),
};

const MALE_FRONT_LEGS = {
  stand: MALE_LEGS_FRONT,
  stepA: MALE_LEGS_FRONT_STEP,
  stepB: mirrorRows(MALE_LEGS_FRONT_STEP),
};

/** The profile is the female profile stretched by one torso row and one leg row. */
const stretchTorso = (rows: readonly string[]): string[] => repeatRow(rows, 3);
const stretchLegs = (rows: readonly string[]): string[] => repeatRow(rows, 3);

const MALE_SIDE_TORSO = {
  stand: stretchTorso(FEMALE_TORSO_SIDE),
  swingA: stretchTorso(FEMALE_TORSO_SIDE_FORWARD),
  swingB: stretchTorso(FEMALE_TORSO_SIDE_BACK),
};

const MALE_SIDE_LEGS = {
  stand: stretchLegs(FEMALE_LEGS_SIDE),
  stepA: stretchLegs(FEMALE_LEGS_SIDE_NEAR_FORWARD),
  stepB: stretchLegs(FEMALE_LEGS_SIDE_NEAR_BACK),
};

const MALE: BodyArt = {
  headTop: 4,
  torsoTop: 16,
  legsTop: 24,
  torso: { front: MALE_FRONT_TORSO, back: MALE_FRONT_TORSO, side: MALE_SIDE_TORSO },
  legs: { front: MALE_FRONT_LEGS, back: MALE_FRONT_LEGS, side: MALE_SIDE_LEGS },
  skirt: { front: MALE_SKIRT_FRONT, back: MALE_SKIRT_FRONT, side: FEMALE_SKIRT_SIDE },
  sit: { front: MALE_SIT_FRONT, back: MALE_SIT_BACK, side: SIT_SIDE },
};

// ── Muscular male: same height, V-shaped, with arms and chest that show ──────

const MUSCULAR_TORSO_FRONT = [
  '.....oSSSSo.....',
  '..oootTTTTtooo..',
  '.oaaattttttaaao.',
  'oaaATttttttTAaao',
  'oaaAtTttttTtAaao',
  '.ofFttttttttFfo.',
  '.ofFttttttttFfo.',
  '.osSttttttttSso.',
  '..oo........oo..',
];

const MUSCULAR_TORSO_FRONT_SWING = [
  '.....oSSSSo.....',
  '..oootTTTTtooo..',
  '.oaaattttttaaao.',
  'oaaATttttttTAaao',
  'oaaAtTttttTtAaao',
  '.ofFttttttttFfo.',
  '.osSttttttttFfo.',
  '..oottttttttSso.',
  '............oo..',
];

// Side view faces right: the back is on the left, the chest pushes forward.
const MUSCULAR_TORSO_SIDE = [
  '.....oSSSo......',
  '....otttTTo.....',
  '...oTtaaAttto...',
  '...oTaaaAttto...',
  '...oTaaaAtttto..',
  '....oTtfFttto...',
  '....oTtfFtto....',
  '....oTtsStto....',
  '.......oo.......',
];

const MUSCULAR_TORSO_SIDE_FORWARD = [
  '.....oSSSo......',
  '....otttTTo.....',
  '...oTttaaAtto...',
  '...oTtaaaAtto...',
  '...oTttaaaAtto..',
  '....oTtttfFtto..',
  '....oTttttsSo...',
  '....oTttttoo....',
  '................',
];

const MUSCULAR_TORSO_SIDE_BACK = [
  '.....oSSSo......',
  '....otttTTo.....',
  '...oTtaaAttto...',
  '...oaaaAtttto...',
  '..oaaAtttttto...',
  '..ofFtttttto....',
  '..osStttttto....',
  '...ootttttto....',
  '................',
];

const MUSCULAR: BodyArt = {
  ...MALE,
  torso: {
    front: {
      stand: MUSCULAR_TORSO_FRONT,
      swingA: MUSCULAR_TORSO_FRONT_SWING,
      swingB: mirrorRows(MUSCULAR_TORSO_FRONT_SWING),
    },
    back: {
      stand: MUSCULAR_TORSO_FRONT,
      swingA: MUSCULAR_TORSO_FRONT_SWING,
      swingB: mirrorRows(MUSCULAR_TORSO_FRONT_SWING),
    },
    side: {
      stand: MUSCULAR_TORSO_SIDE,
      swingA: MUSCULAR_TORSO_SIDE_FORWARD,
      swingB: MUSCULAR_TORSO_SIDE_BACK,
    },
  },
};

export const BODIES: Readonly<Record<BodyType, BodyArt>> = { female: FEMALE, male: MALE };

/** Every drawn body, by name (for tests and the character viewer). */
export const BODY_VARIANTS: Readonly<Record<string, BodyArt>> = {
  female: FEMALE,
  male: MALE,
  'male-muscular': MUSCULAR,
};

/** The body art for a body type and build. The female body has one build. */
export function bodyArt(body: BodyType, build: Build): BodyArt {
  return body === 'male' && build === 'muscular' ? MUSCULAR : BODIES[body];
}
