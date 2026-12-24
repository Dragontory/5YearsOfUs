import { describe, expect, it } from 'vitest';
import { PlaceTextures } from '../src/game/scenes/location/PlaceTextures';

describe('PlaceTextures', () => {
  it('keeps the pictures of the current place and the one before, and lets older ones go', () => {
    const textures = new PlaceTextures();
    textures.enter('park');
    textures.claim('terrain-park');
    textures.claim('light-afternoon');
    expect(textures.release()).toEqual([]);
    textures.enter('zoo');
    textures.claim('terrain-zoo');
    textures.claim('light-night');
    expect(textures.release()).toEqual([]);
    textures.enter('campus');
    textures.claim('terrain-campus');
    textures.claim('light-afternoon');
    // The park's terrain goes; its light stays, as the campus uses it too.
    expect(textures.release()).toEqual(['terrain-park']);
    expect(textures.size).toBe(4);
  });

  it('never lets go of something the place being built claims again', () => {
    const textures = new PlaceTextures();
    for (const place of ['a', 'b', 'c', 'd']) {
      textures.enter(place);
      textures.claim('light-sunny');
      textures.claim(`terrain-${place}`);
      textures.release();
    }
    expect(textures.size).toBe(3); // the light and the last two terrains
  });

  it('keeps everything when going back and forth between two places', () => {
    const textures = new PlaceTextures();
    for (const place of ['disneyland', 'newport', 'disneyland', 'newport']) {
      textures.enter(place);
      textures.claim(`terrain-${place}`);
      expect(textures.release()).toEqual([]);
    }
  });

  it('ignores claims before any place', () => {
    const textures = new PlaceTextures();
    textures.claim('stray');
    expect(textures.size).toBe(0);
  });
});
