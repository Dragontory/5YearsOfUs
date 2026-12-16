import { ball } from './clubProps';
import { PixelBuffer } from './pixelBuffer';

/** Art for the tennis rally: rackets to hold, the ball and its shadow. */

const OUTLINE = '#22161f';

/** A racket standing upright, grip at the bottom center (the hand). */
export function paintRacket(frame: string, frameDark: string): PixelBuffer {
  const art = new PixelBuffer(9, 17);
  art.fillEllipse(4.5, 5, 3.5, 4.5, frame);
  art.fillEllipse(4.5, 5, 2.2, 3.2, '#f3e9e0');
  for (let y = 2; y <= 8; y += 2) art.fillRect(3, y, 3, 1, '#d9cfc4');
  art.fillRect(4, 3, 1, 5, '#d9cfc4');
  art.set(6, 7, frameDark);
  art.set(6, 6, frameDark);
  art.fillRect(4, 10, 1, 2, frameDark);
  art.fillRect(4, 12, 1, 4, '#3b3540');
  art.outline(OUTLINE);
  return art;
}

/** The ball in flight. */
export function paintTennisBall(): PixelBuffer {
  const art = new PixelBuffer(6, 6);
  ball(art, 1, 1);
  art.outline(OUTLINE);
  return art;
}

/** The ball's shadow on the court. */
export function paintBallShadow(): PixelBuffer {
  const art = new PixelBuffer(5, 2);
  art.fillRect(1, 0, 3, 2, '#22161f55');
  art.set(0, 0, '#22161f33');
  art.set(4, 0, '#22161f33');
  return art;
}

/** A small dust mote for the daylight. */
export function paintMote(): PixelBuffer {
  const art = new PixelBuffer(1, 1);
  art.set(0, 0, '#fff7e0');
  return art;
}
