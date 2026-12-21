import { PixelBuffer } from './pixelBuffer';

/**
 * Little vehicles for the journey across the chapter map: a plane seen from above (nose
 * to the left; it is turned to follow its course), a car from the side with suitcases
 * on its roof (nose to the left; mirrored to drive right), and an arrow for the caption.
 */

const OUTLINE = '#2a1c22';

export function paintPlane(): PixelBuffer {
  const art = new PixelBuffer(19, 17);
  const body = '#f6f2ea';
  const shade = '#cfc8bd';
  // Wings, swept back.
  for (let i = 0; i < 7; i++) {
    art.fillRect(7 + Math.round(i * 0.6), 7 - i, 3, 1, i === 6 ? shade : body);
    art.fillRect(7 + Math.round(i * 0.6), 9 + i, 3, 1, shade);
  }
  // Tail fins.
  for (let i = 0; i < 3; i++) {
    art.fillRect(15 + Math.round(i * 0.5), 7 - i, 2, 1, body);
    art.fillRect(15 + Math.round(i * 0.5), 9 + i, 2, 1, shade);
  }
  // The fuselage, a stripe and windows.
  art.fillRect(2, 7, 16, 3, body);
  art.fillRect(1, 8, 1, 1, body);
  art.fillRect(2, 9, 16, 1, shade);
  art.fillRect(16, 7, 2, 3, '#b8202a');
  for (let x = 4; x < 14; x += 2) art.set(x, 8, '#6f9fc0');
  art.outline(OUTLINE);
  return art;
}

export function paintRoadTripCar(): PixelBuffer {
  const art = new PixelBuffer(22, 13);
  // Suitcases on the roof rack.
  art.fillRect(7, 0, 5, 3, '#c0664d');
  art.fillRect(12, 1, 4, 2, '#3f6fa8');
  art.fillRect(6, 3, 11, 1, '#4a4550');
  // Body and windows.
  art.fillRect(5, 4, 12, 4, '#e9dcc0');
  art.fillRect(6, 5, 4, 3, '#8fb8d0');
  art.fillRect(11, 5, 4, 3, '#8fb8d0');
  art.fillRect(1, 7, 20, 4, '#e9dcc0');
  art.fillRect(1, 7, 20, 1, '#f6eedb');
  art.fillRect(1, 9, 20, 1, '#b8202a');
  art.set(1, 8, '#ffe8a0');
  for (const x of [5, 16]) {
    art.fillEllipse(x, 11, 2.2, 2.2, '#2f2b33');
    art.set(x, 11, '#a3a7ae');
  }
  art.outline(OUTLINE);
  return art;
}

/** A small arrow pointing right, for "from → to". */
export function paintJourneyArrow(): PixelBuffer {
  const art = new PixelBuffer(9, 7);
  art.fillRect(0, 3, 7, 1, '#e6a2b4');
  for (let i = 0; i < 4; i++) art.fillRect(5 - i + 3, 3 - i, 1, 2 * i + 1, '#e6a2b4');
  return art;
}
