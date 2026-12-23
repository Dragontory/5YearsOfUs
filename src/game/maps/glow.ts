/**
 * Where a prop or decal glows at night: an ellipse of colored light. Props measure from
 * the middle of their base (x to the right, y upward as negative); decals from their
 * top-left corner.
 */
export interface GlowSpot {
  readonly x: number;
  readonly y: number;
  /** Half-width and half-height of the glow (pixels). */
  readonly rx: number;
  readonly ry: number;
  /** Its color, as 0xRRGGBB. */
  readonly color: number;
  /** How bright, 0–1 (default 0.8). */
  readonly strength?: number;
}

/** Lantern colors. */
export const GLOW = {
  red: 0xff7a4a,
  gold: 0xffc25a,
  warm: 0xffa860,
  pink: 0xff8ad0,
  blue: 0x7ab8ff,
  green: 0x8cff9a,
  violet: 0xd2bcff,
} as const;
