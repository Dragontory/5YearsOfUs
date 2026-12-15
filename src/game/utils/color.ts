/**
 * Tiny color helpers for generating pixel-art palettes from a few base colors.
 * Characters are configured with base colors only; shadows and highlights are derived.
 */

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

interface Hsl {
  readonly h: number; // 0–360
  readonly s: number; // 0–1
  readonly l: number; // 0–1
}

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value);
}

export function parseHex(hex: string): Rgb {
  const match = HEX_COLOR.exec(hex);
  if (!match?.[1]) {
    throw new Error(`"${hex}" is not a hex color like #a1b2c3.`);
  }
  const digits =
    match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join('') : match[1];
  return {
    r: parseInt(digits.slice(0, 2), 16),
    g: parseInt(digits.slice(2, 4), 16),
    b: parseInt(digits.slice(4, 6), 16),
  };
}

export function toHex({ r, g, b }: Rgb): string {
  const channel = (value: number): string =>
    Math.round(clamp(value, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

/** Linear blend: t = 0 gives `from`, t = 1 gives `to`. */
export function mix(from: string, to: string, t: number): string {
  const a = parseHex(from);
  const b = parseHex(to);
  return toHex({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
}

/**
 * Darkens (negative amount) or lightens (positive amount) a color the way pixel artists
 * do: shadows drift toward cool purple, highlights toward warm yellow, rather than
 * just turning grey.
 */
export function shade(hex: string, amount: number): string {
  const { h, s, l } = rgbToHsl(parseHex(hex));
  const hueTarget = amount < 0 ? 265 : 50;
  const shifted = rotateHueToward(h, hueTarget, Math.abs(amount) * 60);
  const saturation = clamp(s + Math.abs(amount) * 0.15, 0, 1);
  return toHex(hslToRgb({ h: shifted, s: saturation, l: clamp(l + amount, 0, 1) }));
}

/** Relative lightness 0–1 (HSL), handy for tests and contrast checks. */
export function lightness(hex: string): number {
  return rgbToHsl(parseHex(hex)).l;
}

function rotateHueToward(hue: number, target: number, maxDegrees: number): number {
  const difference = ((target - hue + 540) % 360) - 180;
  const step = Math.sign(difference) * Math.min(Math.abs(difference), maxDegrees);
  return (hue + step + 360) % 360;
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === red) h = (green - blue) / d + (green < blue ? 6 : 0);
  else if (max === green) h = (blue - red) / d + 2;
  else h = (red - green) / d + 4;
  return { h: h * 60, s, l };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  if (s === 0) {
    return { r: l * 255, g: l * 255, b: l * 255 };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = h / 360;
  return {
    r: hueToChannel(p, q, hue + 1 / 3) * 255,
    g: hueToChannel(p, q, hue) * 255,
    b: hueToChannel(p, q, hue - 1 / 3) * 255,
  };
}

function hueToChannel(p: number, q: number, t: number): number {
  const wrapped = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
  if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped;
  if (wrapped < 1 / 2) return q;
  if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6;
  return p;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
