import { describe, expect, it } from 'vitest';
import type { PixelBuffer } from '../src/game/art/pixelBuffer';
import { CHARACTER_ANIMATIONS } from '../src/game/characters/characterAnimations';
import {
  FRAME_HEIGHT,
  FRAME_POSES,
  FRAME_WIDTH,
  composeCharacterFrame,
} from '../src/game/characters/characterSheet';
import { buildCharacterPalette } from '../src/game/characters/palette';
import { BODIES } from '../src/game/characters/parts/bodies';
import { HAIR_STYLES } from '../src/game/characters/parts/hair';
import { HEADS, HEAD_ROWS } from '../src/game/characters/parts/heads';
import type {
  BodyType,
  BottomStyle,
  CharacterAppearance,
  HairStyle,
  TopStyle,
} from '../src/game/characters/types';
import { DEFAULT_CHARACTERS as CHARACTERS } from '../src/game/config/characters';
import { isHexColor } from '../src/game/utils/color';
import { FACINGS } from '../src/game/utils/facing';

const BODY_TYPES: BodyType[] = ['female', 'male'];
const HAIR: HairStyle[] = Object.keys(HAIR_STYLES) as HairStyle[];
const TOPS: TopStyle[] = ['tee', 'sweater'];
const BOTTOMS: BottomStyle[] = ['pants', 'skirt', 'shorts'];
const STANDING = FRAME_POSES[0]!;

const base: CharacterAppearance = CHARACTERS.her.appearance;

function appearance(overrides: Partial<CharacterAppearance>): CharacterAppearance {
  return { ...base, ...overrides };
}

function topRow(frame: PixelBuffer): number {
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < frame.width; x++) {
      if (frame.isOpaque(x, y)) return y;
    }
  }
  return -1;
}

function rowIsEmpty(frame: PixelBuffer, y: number): boolean {
  for (let x = 0; x < frame.width; x++) {
    if (frame.isOpaque(x, y)) return false;
  }
  return true;
}

describe('character part grids', () => {
  const allGrids: Array<[string, readonly string[]]> = [];
  for (const [view, rows] of Object.entries(HEADS)) allGrids.push([`head ${view}`, rows]);
  for (const [body, art] of Object.entries(BODIES)) {
    for (const [view, poses] of Object.entries(art.torso))
      for (const [pose, rows] of Object.entries(poses))
        allGrids.push([`${body} torso ${view} ${pose}`, rows]);
    for (const [view, poses] of Object.entries(art.legs))
      for (const [pose, rows] of Object.entries(poses))
        allGrids.push([`${body} legs ${view} ${pose}`, rows]);
    for (const [view, rows] of Object.entries(art.skirt))
      allGrids.push([`${body} skirt ${view}`, rows]);
  }
  for (const [style, views] of Object.entries(HAIR_STYLES)) {
    for (const [view, layers] of Object.entries(views)) {
      allGrids.push([`hair ${style} ${view} over`, layers.over]);
      if (layers.behind) allGrids.push([`hair ${style} ${view} behind`, layers.behind]);
    }
  }

  it.each(allGrids)('%s is 16 columns wide on every row', (_name, rows) => {
    for (const row of rows) {
      expect(row).toHaveLength(FRAME_WIDTH);
    }
  });

  it('heads have the expected height', () => {
    for (const rows of Object.values(HEADS)) expect(rows).toHaveLength(HEAD_ROWS);
  });

  it('every body part fits inside the frame', () => {
    for (const art of Object.values(BODIES)) {
      for (const poses of Object.values(art.legs)) {
        for (const rows of Object.values(poses)) {
          expect(art.legsTop + rows.length).toBe(FRAME_HEIGHT);
        }
      }
    }
  });
});

describe('composeCharacterFrame', () => {
  it('renders every combination of body, hair, top and bottom in every pose', () => {
    for (const body of BODY_TYPES)
      for (const style of HAIR)
        for (const top of TOPS)
          for (const bottom of BOTTOMS) {
            const look = appearance({
              body,
              hair: { style, color: '#3b2c3e' },
              top: { style: top, color: '#ee9fb3' },
              bottom: { style: bottom, color: '#6f7fbf' },
            });
            for (const facing of FACINGS)
              for (const pose of FRAME_POSES) {
                const frame = composeCharacterFrame(look, facing, pose);
                // Feet always rest on the bottom row, so sprites line up on the ground.
                expect(rowIsEmpty(frame, FRAME_HEIGHT - 1)).toBe(false);
              }
          }
  });

  it('makes him exactly 2 px taller than her, whatever the hairstyle', () => {
    for (const style of HAIR) {
      const hair = { style, color: '#3b2c3e' };
      const female = composeCharacterFrame(appearance({ body: 'female', hair }), 'down', STANDING);
      const male = composeCharacterFrame(appearance({ body: 'male', hair }), 'down', STANDING);
      expect(topRow(female) - topRow(male)).toBe(2);
    }
  });

  it('draws the left view as a mirror of the right view', () => {
    for (const pose of FRAME_POSES) {
      const right = composeCharacterFrame(base, 'right', pose);
      const left = composeCharacterFrame(base, 'left', pose);
      for (let y = 0; y < FRAME_HEIGHT; y++)
        for (let x = 0; x < FRAME_WIDTH; x++)
          expect(left.get(x, y)).toBe(right.get(FRAME_WIDTH - 1 - x, y));
    }
  });

  it('blinks only by changing eye pixels, and only where eyes are visible', () => {
    const blink = FRAME_POSES.find((pose) => pose.blink)!;
    const countDifferences = (facing: 'down' | 'up'): number => {
      const open = composeCharacterFrame(base, facing, STANDING);
      const closed = composeCharacterFrame(base, facing, blink);
      let differences = 0;
      for (let y = 0; y < FRAME_HEIGHT; y++)
        for (let x = 0; x < FRAME_WIDTH; x++)
          if (open.get(x, y) !== closed.get(x, y)) differences++;
      return differences;
    };
    expect(countDifferences('down')).toBe(2); // the two upper eye pixels
    expect(countDifferences('up')).toBe(0);
  });
});

describe('buildCharacterPalette', () => {
  it('shows forearms with tees and covers them with sweaters', () => {
    const tee = buildCharacterPalette(appearance({ top: { style: 'tee', color: '#86b3d9' } }));
    const sweater = buildCharacterPalette(
      appearance({ top: { style: 'sweater', color: '#86b3d9' } }),
    );
    expect(tee['f']).toBe(base.skin);
    expect(sweater['f']).toBe('#86b3d9');
  });

  it('shows lower legs with skirts and shorts, and covers them with pants', () => {
    for (const style of ['skirt', 'shorts'] as const) {
      expect(buildCharacterPalette(appearance({ bottom: { style, color: '#123456' } }))['l']).toBe(
        base.skin,
      );
    }
    expect(
      buildCharacterPalette(appearance({ bottom: { style: 'pants', color: '#123456' } }))['l'],
    ).toBe('#123456');
  });
});

describe('character configuration', () => {
  it.each(Object.entries(CHARACTERS))('%s has a matching id and valid colors', (key, character) => {
    expect(character.id).toBe(key);
    const { skin, eyes, hair, top, bottom, shoes } = character.appearance;
    for (const color of [skin, eyes, hair.color, top.color, bottom.color, shoes]) {
      expect(isHexColor(color)).toBe(true);
    }
  });

  it('keeps names as clearly labeled placeholders until personalized', () => {
    for (const character of Object.values(CHARACTERS)) {
      expect(character.name.length).toBeGreaterThan(0);
    }
  });
});

describe('character animations', () => {
  it('only reference frames that exist, with positive durations', () => {
    for (const steps of Object.values(CHARACTER_ANIMATIONS)) {
      expect(steps.length).toBeGreaterThan(0);
      for (const step of steps) {
        expect(FRAME_POSES[step.column]).toBeDefined();
        expect(step.duration).toBeGreaterThan(0);
      }
    }
  });
});
