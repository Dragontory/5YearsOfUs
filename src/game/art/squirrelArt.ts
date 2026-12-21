import { PixelBuffer } from './pixelBuffer';

/**
 * A squirrel, as a sheet of three frames facing right (mirrored to face left): on all
 * fours with its tail curled over its back, mid-leap with the tail streaming behind, and
 * sitting up with a nut in its paws. Feet on the bottom row.
 */

export const SQUIRREL_POSES = ['stand', 'leap', 'sit'] as const;
export type SquirrelPose = (typeof SQUIRREL_POSES)[number];

export const SQUIRREL_FRAME = { width: 14, height: 12 } as const;

const COLORS = {
  outline: '#2a1c18',
  body: '#8c7058',
  shade: '#715843',
  belly: '#dcc8a8',
  tail: '#9d8269',
  tailLight: '#bea688',
  eye: '#1d1416',
  nut: '#7a4a2a',
} as const;

type Blob = readonly [cx: number, cy: number, rx: number, ry: number];

/** One pose: blobs of tail and body, then the face and feet. */
function paintPose(art: PixelBuffer, left: number, pose: SquirrelPose): void {
  const frame = new PixelBuffer(SQUIRREL_FRAME.width, SQUIRREL_FRAME.height);
  const blobs = (list: readonly Blob[], color: string): void => {
    for (const [cx, cy, rx, ry] of list) frame.fillEllipse(cx, cy, rx, ry, color);
  };
  if (pose === 'stand') {
    blobs(
      [
        [3, 7, 2.2, 2.2],
        [2.2, 4, 2, 2],
        [3.4, 1.8, 1.8, 1.5],
      ],
      COLORS.tail,
    );
    blobs([[2.6, 4, 1, 1.4]], COLORS.tailLight);
    blobs([[7.5, 8, 3.6, 2.4]], COLORS.body);
    blobs([[7.5, 9.2, 2.6, 1]], COLORS.belly);
    blobs([[11, 6.4, 2.2, 2]], COLORS.body);
    frame.set(10, 4, COLORS.body);
    frame.set(13, 7, COLORS.shade);
    frame.set(11, 6, COLORS.eye);
    for (const x of [5, 10]) frame.fillRect(x, 10, 1, 2, COLORS.shade);
  } else if (pose === 'leap') {
    blobs(
      [
        [2.4, 5.6, 2.2, 1.6],
        [0.8, 4.6, 1.4, 1.4],
      ],
      COLORS.tail,
    );
    blobs([[2.4, 5.2, 1.4, 0.6]], COLORS.tailLight);
    blobs([[7, 7, 4.6, 2]], COLORS.body);
    blobs([[7, 8.1, 3.4, 0.8]], COLORS.belly);
    blobs([[11.6, 5.8, 2, 1.8]], COLORS.body);
    frame.set(11, 3, COLORS.body);
    frame.set(13, 6, COLORS.shade);
    frame.set(12, 5, COLORS.eye);
    frame.fillRect(12, 8, 2, 1, COLORS.shade);
    frame.fillRect(2, 9, 2, 1, COLORS.shade);
  } else {
    blobs(
      [
        [5, 8, 1.8, 2.8],
        [4, 4.4, 1.8, 2],
        [5.2, 1.8, 1.2, 1.2],
      ],
      COLORS.tail,
    );
    blobs([[4.4, 5, 0.8, 1.6]], COLORS.tailLight);
    blobs([[8.2, 7.6, 2.4, 3.4]], COLORS.body);
    blobs([[9, 8, 1.2, 2.4]], COLORS.belly);
    blobs([[9, 3.2, 2, 2]], COLORS.body);
    frame.set(8, 1, COLORS.body);
    frame.set(11, 3, COLORS.shade);
    frame.set(9, 3, COLORS.eye);
    frame.set(10, 6, COLORS.shade);
    frame.set(11, 6, COLORS.nut);
    frame.fillRect(8, 11, 3, 1, COLORS.shade);
  }
  frame.outline(COLORS.outline);
  for (let y = 0; y < SQUIRREL_FRAME.height; y++) {
    for (let x = 0; x < SQUIRREL_FRAME.width; x++) {
      const color = frame.get(x, y);
      if (color) art.set(left + x, y, color);
    }
  }
}

/** All three frames side by side, in SQUIRREL_POSES order. */
export function paintSquirrelSheet(): PixelBuffer {
  const art = new PixelBuffer(SQUIRREL_FRAME.width * SQUIRREL_POSES.length, SQUIRREL_FRAME.height);
  SQUIRREL_POSES.forEach((pose, index) => paintPose(art, index * SQUIRREL_FRAME.width, pose));
  return art;
}
