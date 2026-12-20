import { PixelBuffer } from './pixelBuffer';
import { dither } from './dither';

/**
 * Art laid over the rink's ice (chapter 2): the markings frozen beneath its surface and
 * the reflections of the ceiling lamps on top of it.
 */

/** Size of the ice the markings are drawn for: 32 × 15 tiles. */
export const RINK_ICE = { width: 512, height: 240 } as const;

/** Under the ice, the paint looks pale and soft. */
const MARK = { red: '#e3a0a6', blue: '#9db8e2', crease: '#bcd6ef', logo: '#a9c4e8' };

function circle(art: PixelBuffer, cx: number, cy: number, radius: number, color: string): void {
  const steps = Math.ceil(radius * 8);
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    art.set(
      Math.round(cx + Math.cos(angle) * radius),
      Math.round(cy + Math.sin(angle) * radius),
      color,
    );
  }
}

/** A round dot centered on the pixel (cx, cy), like the circles. */
function dot(art: PixelBuffer, cx: number, cy: number, color: string): void {
  art.fillEllipse(cx + 0.5, cy + 0.5, 2.5, 2.5, color);
}

/** Center line, blue lines, goal lines and creases, faceoff circles and a snowflake logo. */
export function paintRinkMarkings(): PixelBuffer {
  const { width, height } = RINK_ICE;
  const art = new PixelBuffer(width, height);
  const middle = { x: width / 2, y: height / 2 };
  // Blue lines split the rink into three zones; the red line halves it.
  for (const x of [192, width - 195]) art.fillRect(x, 0, 3, height, MARK.blue);
  art.fillRect(middle.x - 1, 0, 2, height, MARK.red);
  // Goal lines near each end, with a crease in front of each goal.
  for (const [x, toward] of [
    [28, 1],
    [width - 29, -1],
  ] as const) {
    art.fillRect(x, 8, 1, height - 16, MARK.red);
    for (let dy = -14; dy <= 14; dy++) {
      const reach = Math.round(Math.sqrt(14 * 14 - dy * dy));
      for (let dx = 1; dx <= reach; dx++) {
        art.set(x + dx * toward, middle.y + dy, dx === reach ? MARK.red : MARK.crease);
      }
    }
  }
  // Faceoff circles in each end, dots in the neutral zone, and center ice.
  for (const x of [80, width - 81]) {
    for (const y of [58, height - 59]) {
      circle(art, x, y, 34, MARK.red);
      dot(art, x, y, MARK.red);
    }
  }
  for (const x of [206, width - 207]) {
    for (const y of [58, height - 59]) dot(art, x, y, MARK.red);
  }
  circle(art, middle.x, middle.y, 38, MARK.blue);
  // A six-armed snowflake at center ice.
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm / 6) * 2 * Math.PI + Math.PI / 2;
    const ax = Math.cos(angle);
    const ay = Math.sin(angle);
    for (let r = 4; r <= 24; r++) {
      art.set(Math.round(middle.x + ax * r), Math.round(middle.y + ay * r), MARK.logo);
    }
    // Two pairs of little branches on each arm.
    for (const along of [12, 18]) {
      for (const side of [-1, 1]) {
        const bx = middle.x + ax * along;
        const by = middle.y + ay * along;
        const branch = angle + side * (Math.PI / 3);
        for (let r = 1; r <= 5; r++) {
          art.set(
            Math.round(bx + Math.cos(branch) * r),
            Math.round(by + Math.sin(branch) * r),
            MARK.logo,
          );
        }
      }
    }
  }
  art.fillEllipse(middle.x, middle.y, 3.5, 3.5, MARK.blue);
  return art;
}

/**
 * A ceiling lamp reflected in the ice: a soft oval of light, brightest in the middle,
 * dithered so it fades out without banding. Drawn additively.
 */
export function paintIceGlare(): PixelBuffer {
  const width = 80;
  const height = 30;
  const art = new PixelBuffer(width, height);
  const bands = ['', '#07090b', '#0d1115', '#14191f'];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x + 0.5 - width / 2) / (width / 2);
      const dy = (y + 0.5 - height / 2) / (height / 2);
      const strength = Math.max(0, 1 - Math.hypot(dx, dy)) * (bands.length - 1);
      const level = Math.min(
        bands.length - 1,
        Math.floor(strength + Number(dither(x, y, strength % 1))),
      );
      const color = bands[level];
      if (color) art.set(x, y, color);
    }
  }
  return art;
}
