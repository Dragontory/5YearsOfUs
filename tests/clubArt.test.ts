import { describe, expect, it } from 'vitest';
import { COURT_LINES } from '../src/game/art/clubDecals';
import { paintClubTileset } from '../src/game/art/clubTileset';
import { RINK_ICE, paintRinkMarkings } from '../src/game/art/rinkDecals';
import { paintRinkTileset } from '../src/game/art/rinkTileset';
import {
  DECAL_PAINTERS,
  LETTERED_PAINTERS,
  PROP_PAINTERS,
} from '../src/game/art/proceduralTextures';
import { TextureKeys } from '../src/game/art/textureKeys';
import { DECAL_KINDS } from '../src/game/maps/decals';
import { PROP_KINDS, PROP_SPECS, propTextureKey, propWidth } from '../src/game/maps/props';
import { TILESETS } from '../src/game/maps/tilesets';

const TILE = 16;
const sandboxTextures: readonly string[] = Object.values(TextureKeys);

describe('tennis club art', () => {
  it('paints every club tile, fully opaque, side by side', () => {
    const sheet = paintClubTileset(TILE);
    expect(sheet.width).toBe(TILE * TILESETS.club.tiles.length);
    expect(sheet.height).toBe(TILE);
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y), `${x},${y}`).toBe(true);
    }
  });

  it('paints every prop kind, and the art sits on its footprint', () => {
    for (const kind of PROP_KINDS) {
      const spec = PROP_SPECS[kind];
      const lettered = LETTERED_PAINTERS[kind];
      const lettering = spec.lettering;
      const paint = lettered && lettering ? () => lettered(lettering.text) : PROP_PAINTERS[kind];
      if (!paint) {
        // The sandbox props have their own textures.
        expect(sandboxTextures, kind).toContain(spec.texture);
        continue;
      }
      expect(spec.texture).toBe(propTextureKey(kind));
      const art = paint();
      const footprint = propWidth(kind) * TILE;
      // No wider than the footprint plus a little overhang (posts, outlines); a tree's
      // crown may spread over a tile on each side.
      expect(art.width, kind).toBeLessThanOrEqual(footprint + (spec.tall ? 2 * TILE + 2 : 8));
      expect(spec.body.width, kind).toBeLessThanOrEqual(footprint);
      // Something is drawn on the bottom rows, so it stands on its base.
      let bottom = -1;
      for (let y = art.height - 1; y >= 0 && bottom < 0; y--) {
        for (let x = 0; x < art.width; x++) if (art.isOpaque(x, y)) bottom = y;
      }
      expect(art.height - 1 - bottom, kind).toBeLessThanOrEqual(2);
    }
  });

  it('hangs pictures on walls without blocking anyone', () => {
    for (const kind of [
      'window',
      'banner',
      'scoreboard',
      'clock',
      'photo-frame',
      'court-sign',
      'notice-board',
    ] as const) {
      expect(PROP_SPECS[kind].solid, kind).toBe(false);
      expect(PROP_SPECS[kind].lift, kind).toBeGreaterThan(0);
    }
  });

  it('draws the court lines to tennis proportions, 2 px wide', () => {
    const lines = DECAL_PAINTERS['court-lines']();
    expect(lines.width).toBe(COURT_LINES.width + 2);
    expect(lines.height).toBe(COURT_LINES.length + 2);
    // Baselines and sidelines run the whole way.
    for (let x = 0; x < lines.width; x++)
      expect(lines.isOpaque(x, 0) && lines.isOpaque(x, 1)).toBe(true);
    for (let y = 0; y < lines.height; y++)
      expect(lines.isOpaque(0, y) && lines.isOpaque(1, y)).toBe(true);
    // Nothing is painted across the middle of the court (the net goes there).
    const mid = Math.round(lines.height / 2);
    expect(lines.isOpaque(Math.round(lines.width / 4), mid)).toBe(false);
  });

  it('paints every decal kind', () => {
    for (const kind of DECAL_KINDS) {
      const art = DECAL_PAINTERS[kind]();
      expect(art.width * art.height, kind).toBeGreaterThan(0);
    }
  });
});

describe('ice rink art', () => {
  it('paints every rink tile, fully opaque, side by side', () => {
    const sheet = paintRinkTileset(TILE);
    expect(sheet.width).toBe(TILE * TILESETS.rink.tiles.length);
    expect(sheet.height).toBe(TILE);
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y), `${x},${y}`).toBe(true);
    }
  });

  it('paints the same rink every time (seeded)', () => {
    const a = paintRinkTileset(TILE);
    const b = paintRinkTileset(TILE);
    for (let x = 0; x < a.width; x += 3) expect(a.get(x, 7)).toBe(b.get(x, 7));
  });

  it('paints markings the size of the ice, mirrored end to end', () => {
    const markings = paintRinkMarkings();
    expect({ width: markings.width, height: markings.height }).toEqual(RINK_ICE);
    // The two ends match (the snowflake logo at center aside).
    for (let y = 0; y < markings.height; y++) {
      for (let x = 0; x < 150; x++) {
        expect(markings.isOpaque(x, y), `${x},${y}`).toBe(
          markings.isOpaque(markings.width - 1 - x, y),
        );
      }
    }
  });
});
