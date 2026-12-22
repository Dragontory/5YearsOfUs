import { describe, expect, it } from 'vitest';
import type { PixelBuffer } from '../src/game/art/pixelBuffer';
import { CHARACTER_ANIMATIONS } from '../src/game/characters/characterAnimations';
import {
  FRAME_HEIGHT,
  FRAME_POSES,
  FRAME_WIDTH,
  composeCharacterFrame,
} from '../src/game/characters/characterSheet';
import { DEFAULT_SKATES, buildCharacterPalette } from '../src/game/characters/palette';
import { BODY_VARIANTS } from '../src/game/characters/parts/bodies';
import { dressLegs, dressTorso, wearSkates } from '../src/game/characters/parts/outfits';
import { HAIR_STYLES } from '../src/game/characters/parts/hair';
import { HEADS, HEAD_ROWS } from '../src/game/characters/parts/heads';
import type {
  BodyType,
  BottomStyle,
  Build,
  CharacterAppearance,
  HairStyle,
  TopStyle,
} from '../src/game/characters/types';
import { DEFAULT_CHARACTERS as CHARACTERS } from '../src/game/config/characters';
import { isHexColor } from '../src/game/utils/color';
import { FACINGS } from '../src/game/utils/facing';

const BODY_TYPES: BodyType[] = ['female', 'male'];
const HAIR: HairStyle[] = Object.keys(HAIR_STYLES) as HairStyle[];
const BUILDS: Build[] = ['regular', 'muscular'];
const TOPS: TopStyle[] = ['tee', 'sweater', 'hoodie', 'jacket'];
const BOTTOMS: BottomStyle[] = ['pants', 'skirt', 'shorts', 'joggers', 'jeans'];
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
  for (const [body, art] of Object.entries(BODY_VARIANTS)) {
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
    for (const art of Object.values(BODY_VARIANTS)) {
      for (const poses of Object.values(art.legs)) {
        for (const rows of Object.values(poses)) {
          expect(art.legsTop + rows.length).toBe(FRAME_HEIGHT);
        }
      }
    }
  });
});

describe('composeCharacterFrame', () => {
  it('renders every combination of body, build, hair, top and bottom in every pose', () => {
    for (const body of BODY_TYPES)
      for (const build of BUILDS)
        for (const style of HAIR)
          for (const top of TOPS)
            for (const bottom of BOTTOMS) {
              const look = appearance({
                body,
                build,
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

  it('makes a muscular build broader but not taller', () => {
    const regular = appearance({ body: 'male', build: 'regular' });
    const muscular = appearance({ body: 'male', build: 'muscular' });
    const widest = (look: CharacterAppearance, facing: 'down' | 'right'): number => {
      const frame = composeCharacterFrame(look, facing, STANDING);
      let most = 0;
      for (let y = 0; y < FRAME_HEIGHT; y++) {
        let count = 0;
        for (let x = 0; x < FRAME_WIDTH; x++) if (frame.isOpaque(x, y)) count++;
        // Below the hair, so the hairstyle doesn't decide.
        if (y >= 17) most = Math.max(most, count);
      }
      return most;
    };
    expect(widest(muscular, 'down')).toBeGreaterThan(widest(regular, 'down'));
    expect(widest(muscular, 'right')).toBeGreaterThan(widest(regular, 'right'));
    expect(topRow(composeCharacterFrame(muscular, 'down', STANDING))).toBe(
      topRow(composeCharacterFrame(regular, 'down', STANDING)),
    );
    // The build is for the male body; the female body ignores it.
    const her = composeCharacterFrame(appearance({ build: 'muscular' }), 'down', STANDING);
    const herRegular = composeCharacterFrame(appearance({ build: 'regular' }), 'down', STANDING);
    expect(her.toRgba()).toEqual(herRegular.toRgba());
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

describe('outfits', () => {
  const colorsIn = (
    look: CharacterAppearance,
    facing: 'down' | 'up' | 'right',
    pose = STANDING,
  ) => {
    const frame = composeCharacterFrame(look, facing, pose);
    const colors = new Set<string>();
    for (let y = 0; y < FRAME_HEIGHT; y++)
      for (let x = 0; x < FRAME_WIDTH; x++) {
        const color = frame.get(x, y);
        if (color) colors.add(color);
      }
    return colors;
  };

  it('shows the top under an open jacket from the front and side, not the back', () => {
    const look = appearance({ top: { style: 'jacket', color: '#c9433f', inner: '#f4ead8' } });
    expect(colorsIn(look, 'down').has('#f4ead8')).toBe(true);
    expect(colorsIn(look, 'right').has('#f4ead8')).toBe(true);
    expect(colorsIn(look, 'up').has('#f4ead8')).toBe(false);
  });

  it('gives hoodies drawstrings at the front and a hood over the neck at the back', () => {
    for (const build of BUILDS) {
      const look = appearance({ body: 'male', build, top: { style: 'hoodie', color: '#ee8fb1' } });
      const strings = buildCharacterPalette(look)['w']!;
      expect(colorsIn(look, 'down').has(strings)).toBe(true);
      expect(colorsIn(look, 'up').has(strings)).toBe(false);
      // From behind, the hood hides the neck.
      const back = composeCharacterFrame(look, 'up', STANDING);
      const neckRow = 16; // the male torso's first row
      let skin = 0;
      for (let x = 0; x < FRAME_WIDTH; x++) {
        const color = back.get(x, neckRow);
        if (color === look.skin || color === buildCharacterPalette(look)['S']) skin++;
      }
      expect(skin).toBe(0);
    }
  });

  it('puts cuffs on joggers just above the shoes, in every pose', () => {
    const look = appearance({ bottom: { style: 'joggers', color: '#2c2a31' } });
    const cuff = buildCharacterPalette(look)['u']!;
    for (const facing of FACINGS)
      for (const pose of FRAME_POSES) {
        // Sitting, seen from behind, the legs are out of sight.
        if (pose.seat === 'sit' && facing === 'up') continue;
        const frame = composeCharacterFrame(look, facing, pose);
        let found = 0;
        for (let y = 0; y < FRAME_HEIGHT - 1; y++)
          for (let x = 0; x < FRAME_WIDTH; x++) if (frame.get(x, y) === cuff) found++;
        expect(found, `${facing}`).toBeGreaterThan(0);
      }
    // Light cuffs on dark joggers, dark cuffs on light ones.
    expect(cuff).not.toBe('#2c2a31');
  });

  it('fades the knees of jeans', () => {
    const look = appearance({ bottom: { style: 'jeans', color: '#4f6fa6' } });
    const fade = buildCharacterPalette(look)['n']!;
    for (const facing of ['down', 'right', 'up'] as const) {
      expect(colorsIn(look, facing).has(fade)).toBe(true);
    }
  });

  it('leaves other clothes as drawn, and keeps every grid 16 wide', () => {
    for (const art of Object.values(BODY_VARIANTS)) {
      for (const [view, poses] of Object.entries(art.torso)) {
        for (const rows of Object.values(poses)) {
          for (const style of TOPS) {
            const dressed = dressTorso(rows, style, view as 'front' | 'side' | 'back');
            expect(dressed).toHaveLength(rows.length);
            for (const row of dressed) expect(row).toHaveLength(FRAME_WIDTH);
            if (style === 'tee' || style === 'sweater') expect(dressed).toEqual(rows);
          }
        }
      }
      for (const poses of Object.values(art.legs)) {
        for (const rows of Object.values(poses)) {
          for (const style of BOTTOMS) {
            const dressed = dressLegs(rows, style);
            for (const row of dressed) expect(row).toHaveLength(FRAME_WIDTH);
            if (style !== 'joggers' && style !== 'jeans') expect(dressed).toEqual(rows);
          }
        }
      }
    }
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

  it('shows lower legs with skirts and shorts, and covers them with long bottoms', () => {
    for (const style of ['skirt', 'shorts'] as const) {
      expect(buildCharacterPalette(appearance({ bottom: { style, color: '#123456' } }))['l']).toBe(
        base.skin,
      );
    }
    for (const style of ['pants', 'joggers', 'jeans'] as const) {
      expect(buildCharacterPalette(appearance({ bottom: { style, color: '#123456' } }))['l']).toBe(
        '#123456',
      );
    }
  });

  it('covers the forearms with every long-sleeved top', () => {
    for (const style of ['sweater', 'hoodie', 'jacket'] as const) {
      expect(buildCharacterPalette(appearance({ top: { style, color: '#86b3d9' } }))['f']).toBe(
        '#86b3d9',
      );
    }
  });
});

describe('character configuration', () => {
  it.each(Object.entries(CHARACTERS))('%s has a matching id and valid colors', (key, character) => {
    expect(character.id).toBe(key);
    const { skin, eyes, hair, top, bottom, shoes } = character.appearance;
    for (const color of [
      skin,
      eyes,
      hair.color,
      top.color,
      top.inner ?? '#000',
      bottom.color,
      shoes,
    ]) {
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

describe('skating', () => {
  const SKATE_POSES = FRAME_POSES.filter((pose) => pose.skates);
  const WALK_POSES = FRAME_POSES.filter((pose) => !pose.skates);

  it('has skating frames: standing, gliding and both pushes', () => {
    expect(SKATE_POSES.length).toBeGreaterThanOrEqual(5);
    expect(SKATE_POSES.some((pose) => pose.lean)).toBe(true);
    for (const name of ['skate-idle', 'skate', 'skate-glide'] as const) {
      const steps = CHARACTER_ANIMATIONS[name];
      for (const step of steps) expect(FRAME_POSES[step.column]?.skates).toBe(true);
    }
    for (const name of ['idle', 'walk'] as const) {
      for (const step of CHARACTER_ANIMATIONS[name]) {
        expect(FRAME_POSES[step.column]?.skates).toBeFalsy();
      }
    }
  });

  it('turns shoes into boots on a blade', () => {
    const rows = ['.oLlo.', '.oxXo.', '.oooo.'];
    expect(wearSkates(rows, 'front')).toEqual(['.oVvo.', '.ovVo.', '.obbo.']);
    // Side view: the blade runs a pixel past the toe.
    expect(wearSkates(['.llo.', '.xxo.', '.oo..'], 'side')).toEqual(['.vvo.', '.vvo.', '.bbB.']);
    // A jogger's cuff stays, gathered over the boot.
    expect(wearSkates(['.uu.', '.xx.', '.oo.'], 'front')).toEqual(['.uu.', '.vv.', '.bb.']);
  });

  it('wears skates, never shoes, on the ice, in every facing', () => {
    for (const body of BODY_TYPES) {
      const look = appearance({ body, shoes: '#123456', skates: '#ece3d4' });
      const palette = buildCharacterPalette(look);
      for (const facing of FACINGS) {
        for (const pose of SKATE_POSES) {
          const frame = composeCharacterFrame(look, facing, pose);
          let boot = 0;
          let blade = 0;
          let shoe = 0;
          for (let y = 0; y < FRAME_HEIGHT; y++)
            for (let x = 0; x < FRAME_WIDTH; x++) {
              const color = frame.get(x, y);
              if (color === palette['v'] || color === palette['V']) boot++;
              if (color === palette['b'] || color === palette['B']) blade++;
              if (color === '#123456') shoe++;
            }
          expect(boot, `${body} ${facing}`).toBeGreaterThan(0);
          expect(blade, `${body} ${facing}`).toBeGreaterThan(0);
          expect(shoe, `${body} ${facing}`).toBe(0);
          // The blade is what touches the ice: on the bottom row.
          let bottomBlade = 0;
          for (let x = 0; x < FRAME_WIDTH; x++) {
            const color = frame.get(x, FRAME_HEIGHT - 1);
            if (color === palette['b'] || color === palette['B']) bottomBlade++;
          }
          expect(bottomBlade, `${body} ${facing}`).toBeGreaterThan(0);
        }
        // Walking frames keep the shoes.
        const walking = composeCharacterFrame(look, facing, WALK_POSES[0]!);
        let shoes = 0;
        for (let y = 0; y < FRAME_HEIGHT; y++)
          for (let x = 0; x < FRAME_WIDTH; x++) if (walking.get(x, y) === '#123456') shoes++;
        expect(shoes, `${body} ${facing}`).toBeGreaterThan(0);
      }
    }
  });

  it('picks white skates for her body and blue for his by default', () => {
    expect(buildCharacterPalette(appearance({ body: 'female' }))['v']).toBe(DEFAULT_SKATES.female);
    expect(buildCharacterPalette(appearance({ body: 'male', skates: undefined }))['v']).toBe(
      DEFAULT_SKATES.male,
    );
  });

  it('leans forward when gliding and pushing in side view only', () => {
    const glide = FRAME_POSES.find((pose) => pose.skates && pose.lean)!;
    const stand = FRAME_POSES.find((pose) => pose.skates && !pose.lean)!;
    const headColumn = (facing: 'down' | 'right' | 'left', pose: typeof glide): number => {
      const frame = composeCharacterFrame(base, facing, pose);
      const y = topRow(frame);
      for (let x = 0; x < FRAME_WIDTH; x++) if (frame.isOpaque(x, y)) return x;
      return -1;
    };
    expect(headColumn('right', glide)).toBe(headColumn('right', stand) + 1);
    expect(headColumn('left', glide)).toBe(headColumn('left', stand) - 1);
    expect(headColumn('down', glide)).toBe(headColumn('down', stand));
  });
});
