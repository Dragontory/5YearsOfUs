import { PixelBuffer } from '../art/pixelBuffer';
import { parsePixelGrid } from '../art/pixelGrid';
import { FACINGS, type Facing } from '../utils/facing';
import { buildCharacterPalette } from './palette';
import { bodyArt } from './parts/bodies';
import { mirrorRows } from './parts/gridTransforms';
import { dressLegs, dressTorso, wearBackpack, wearSkates } from './parts/outfits';
import { HAIR_STYLES } from './parts/hair';
import { HEADS } from './parts/heads';
import type { ArmPose, CharacterAppearance, LegPose, View } from './types';

/**
 * Builds a character's sprite sheet by layering parts (legs, skirt, torso, head, hair)
 * colored with the character's palette.
 *
 * Sheet layout: one row per facing (down, left, right, up), one column per pose below.
 * All frames are 16×32 with the feet on the bottom row.
 */
export const FRAME_WIDTH = 16;
export const FRAME_HEIGHT = 32;

export interface FramePose {
  readonly legs: LegPose;
  readonly arms: ArmPose;
  /** Moves the upper body down by this many pixels (breathing, weight shift). */
  readonly bob: 0 | 1;
  readonly blink: boolean;
  /** Ice skates instead of shoes. */
  readonly skates?: boolean;
  /** Leans the upper body a pixel forward (side view), as when gliding on skates. */
  readonly lean?: boolean;
  /**
   * Sitting on the ground (`sit`), or halfway down, sitting down or getting up
   * (`crouch`): the upper body comes down over the folded legs.
   */
  readonly seat?: 'sit' | 'crouch';
  /**
   * Sitting, leaning to one side (on the shoulder of whoever sits there): the body a
   * pixel that way, the head two, and a pixel lower. -1 is left on screen, 1 right (from
   * the side, as facing right; the left view is its mirror).
   */
  readonly tilt?: -1 | 1;
}

/** Columns of the sheet. Animations reference these by index. */
export const FRAME_POSES: readonly FramePose[] = [
  { legs: 'stand', arms: 'stand', bob: 0, blink: false }, // 0 standing
  { legs: 'stand', arms: 'stand', bob: 1, blink: false }, // 1 breathing out
  { legs: 'stand', arms: 'stand', bob: 0, blink: true }, //  2 blink
  { legs: 'stepA', arms: 'swingB', bob: 1, blink: false }, // 3 stride (arms oppose legs)
  { legs: 'stepB', arms: 'swingA', bob: 1, blink: false }, // 4 other stride
  // On the ice.
  { legs: 'stand', arms: 'stand', bob: 0, blink: false, skates: true }, // 5 standing
  { legs: 'stand', arms: 'stand', bob: 1, blink: false, skates: true }, // 6 breathing out
  { legs: 'stand', arms: 'stand', bob: 0, blink: true, skates: true }, //  7 blink
  { legs: 'stand', arms: 'stand', bob: 1, blink: false, skates: true, lean: true }, // 8 glide
  { legs: 'stepA', arms: 'swingB', bob: 1, blink: false, skates: true, lean: true }, // 9 push
  { legs: 'stepB', arms: 'swingA', bob: 1, blink: false, skates: true, lean: true }, // 10 push
  // Sitting on the ground.
  { legs: 'stand', arms: 'stand', bob: 0, blink: false, seat: 'sit' }, //            11 sitting
  { legs: 'stand', arms: 'stand', bob: 1, blink: false, seat: 'sit' }, //            12 breathing out
  { legs: 'stand', arms: 'stand', bob: 0, blink: false, seat: 'sit', tilt: 1 }, //   13 leaning right
  { legs: 'stand', arms: 'stand', bob: 1, blink: false, seat: 'sit', tilt: 1 }, //   14 breathing out
  { legs: 'stand', arms: 'stand', bob: 0, blink: false, seat: 'sit', tilt: -1 }, //  15 leaning left
  { legs: 'stand', arms: 'stand', bob: 1, blink: false, seat: 'sit', tilt: -1 }, //  16 breathing out
  { legs: 'stand', arms: 'stand', bob: 0, blink: false, seat: 'crouch' }, //          17 halfway down
  // Together: a hug (from the side, eyes closed), and holding hands (from the front or
  // behind) with the arm on the right or left of the picture.
  { legs: 'stand', arms: 'hug', bob: 0, blink: true, lean: true }, //                18 hug
  { legs: 'stand', arms: 'hug', bob: 1, blink: true, lean: true }, //                19 breathing out
  { legs: 'stand', arms: 'reach-right', bob: 0, blink: false }, //                   20 hand right
  { legs: 'stand', arms: 'reach-right', bob: 1, blink: false }, //                   21 breathing out
  { legs: 'stand', arms: 'reach-left', bob: 0, blink: false }, //                    22 hand left
  { legs: 'stand', arms: 'reach-left', bob: 1, blink: false }, //                    23 breathing out
];

export const SHEET_WIDTH = FRAME_WIDTH * FRAME_POSES.length;
export const SHEET_HEIGHT = FRAME_HEIGHT * FACINGS.length;

const VIEW_FOR_FACING: Readonly<Record<Facing, View>> = {
  down: 'front',
  up: 'back',
  left: 'side',
  right: 'side',
};

type LayerName = 'hairBehind' | 'legs' | 'skirt' | 'torso' | 'head' | 'hairOver';

/** Halfway down, the thighs (these rows of the standing legs) are hidden. */
const CROUCH_HIDDEN_ROWS = [2, 3];

/** Draw order per view: what is in front of what. */
const LAYER_ORDER: Readonly<Record<View, readonly LayerName[]>> = {
  front: ['hairBehind', 'legs', 'skirt', 'torso', 'head', 'hairOver'],
  side: ['legs', 'skirt', 'torso', 'hairBehind', 'head', 'hairOver'],
  back: ['legs', 'skirt', 'torso', 'head', 'hairBehind', 'hairOver'],
};

interface Layer {
  readonly rows: readonly string[];
  readonly top: number;
  /** Leans with the upper body. */
  readonly upper?: boolean;
  /** Tilts with the head (sitting, leaning to one side). */
  readonly head?: boolean;
}

export function composeCharacterFrame(
  appearance: CharacterAppearance,
  facing: Facing,
  pose: FramePose,
): PixelBuffer {
  const view = VIEW_FOR_FACING[facing];
  const body = bodyArt(appearance.body, appearance.build);
  const hair = HAIR_STYLES[appearance.hair.style][view];
  const palette = buildCharacterPalette(appearance, { blink: pose.blink });

  // Sitting, the legs fold away and everything above them comes down.
  const standing = body.legs[view][pose.legs];
  const folded =
    pose.seat === 'sit'
      ? body.sit[view]
      : pose.seat === 'crouch'
        ? standing.filter((_row, index) => !CROUCH_HIDDEN_ROWS.includes(index))
        : standing;
  const legsTop = FRAME_HEIGHT - folded.length;
  const drop = legsTop - body.legsTop;
  // (From the side the tilt follows the right-facing view, which the left one mirrors.)
  const tilt = pose.seat === 'sit' ? (pose.tilt ?? 0) * (facing === 'left' ? -1 : 1) : 0;
  const lift = pose.bob + drop;
  const headLift = lift + (tilt === 0 ? 0 : 1);
  const hairTop = body.headTop - 1 + headLift;

  const legs = dressLegs(folded, appearance.bottom.style);
  const top = dressTorso(body.torso[view][pose.arms], appearance.top.style, view);
  const layers: Readonly<Record<LayerName, Layer | null>> = {
    hairBehind: hair.behind ? { rows: hair.behind, top: hairTop, upper: true, head: true } : null,
    legs: { rows: pose.skates ? wearSkates(legs, view) : legs, top: legsTop },
    skirt:
      appearance.bottom.style === 'skirt'
        ? { rows: body.skirt[view], top: legsTop + pose.bob }
        : null,
    torso: {
      rows: appearance.bag === undefined ? top : wearBackpack(top, view),
      top: body.torsoTop + lift,
      upper: true,
    },
    head: { rows: HEADS[view], top: body.headTop + headLift, upper: true, head: true },
    hairOver: { rows: hair.over, top: hairTop, upper: true, head: true },
  };
  // Leaning forward only shows from the side.
  const lean = pose.lean && view === 'side' ? (facing === 'left' ? -1 : 1) : 0;

  const frame = new PixelBuffer(FRAME_WIDTH, FRAME_HEIGHT);
  for (const name of LAYER_ORDER[view]) {
    const layer = layers[name];
    if (layer) {
      const rows = facing === 'left' ? mirrorRows(layer.rows) : layer.rows;
      const shift = layer.upper ? lean + (layer.head ? 2 * tilt : tilt) : 0;
      frame.stamp(parsePixelGrid(rows, palette), shift, layer.top);
    }
  }
  return frame;
}

export function frameName(facing: Facing, column: number): string {
  return `${facing}-${column}`;
}

/** Paints the whole sheet (SHEET_WIDTH × SHEET_HEIGHT) into a canvas context. */
export function paintCharacterSheet(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
): void {
  FACINGS.forEach((facing, row) => {
    FRAME_POSES.forEach((pose, column) => {
      composeCharacterFrame(appearance, facing, pose).draw(
        ctx,
        column * FRAME_WIDTH,
        row * FRAME_HEIGHT,
      );
    });
  });
}
