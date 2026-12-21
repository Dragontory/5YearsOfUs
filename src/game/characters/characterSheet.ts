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
  const hairTop = body.headTop - 1 + pose.bob;

  const legs = dressLegs(body.legs[view][pose.legs], appearance.bottom.style);
  const top = dressTorso(body.torso[view][pose.arms], appearance.top.style, view);
  const layers: Readonly<Record<LayerName, Layer | null>> = {
    hairBehind: hair.behind ? { rows: hair.behind, top: hairTop, upper: true } : null,
    legs: { rows: pose.skates ? wearSkates(legs, view) : legs, top: body.legsTop },
    skirt:
      appearance.bottom.style === 'skirt'
        ? { rows: body.skirt[view], top: body.legsTop + pose.bob }
        : null,
    torso: {
      rows: appearance.bag === undefined ? top : wearBackpack(top, view),
      top: body.torsoTop + pose.bob,
      upper: true,
    },
    head: { rows: HEADS[view], top: body.headTop + pose.bob, upper: true },
    hairOver: { rows: hair.over, top: hairTop, upper: true },
  };
  // Leaning forward only shows from the side.
  const lean = pose.lean && view === 'side' ? (facing === 'left' ? -1 : 1) : 0;

  const frame = new PixelBuffer(FRAME_WIDTH, FRAME_HEIGHT);
  for (const name of LAYER_ORDER[view]) {
    const layer = layers[name];
    if (layer) {
      const rows = facing === 'left' ? mirrorRows(layer.rows) : layer.rows;
      frame.stamp(parsePixelGrid(rows, palette), layer.upper ? lean : 0, layer.top);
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
