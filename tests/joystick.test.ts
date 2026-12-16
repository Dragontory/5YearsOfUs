import { describe, expect, it } from 'vitest';
import { touchControlsModeFromQuery } from '../src/game/systems/TouchControls';
import { NO_DIRECTION, combineDirections, joystickToDirections } from '../src/game/utils/joystick';

const held = (input: ReturnType<typeof joystickToDirections>): string =>
  (['up', 'down', 'left', 'right'] as const).filter((d) => input[d]).join('+');

describe('joystickToDirections', () => {
  it('ignores small movements inside the dead zone', () => {
    expect(joystickToDirections(5, 5, 40)).toEqual(NO_DIRECTION);
  });

  it.each([
    [40, 0, 'right'],
    [28, 28, 'down+right'],
    [0, 40, 'down'],
    [-28, 28, 'down+left'],
    [-40, 0, 'left'],
    [-28, -28, 'up+left'],
    [0, -40, 'up'],
    [28, -28, 'up+right'],
  ])('maps a drag of (%i, %i) to %s', (dx, dy, expected) => {
    expect(held(joystickToDirections(dx, dy, 40))).toBe(expected);
  });

  it('snaps nearly-straight drags to a single direction', () => {
    expect(held(joystickToDirections(40, 8, 40))).toBe('right');
  });
});

describe('combineDirections', () => {
  it('merges keyboard and touch input', () => {
    expect(
      combineDirections([
        { ...NO_DIRECTION, up: true },
        { ...NO_DIRECTION, right: true },
      ]),
    ).toEqual({ up: true, down: false, left: false, right: true });
  });
});

describe('touchControlsModeFromQuery', () => {
  it('reads the ?touch= override', () => {
    expect(touchControlsModeFromQuery('?touch=1')).toBe('on');
    expect(touchControlsModeFromQuery('?touch=off')).toBe('off');
    // No (valid) override: the settings decide.
    expect(touchControlsModeFromQuery('')).toBeUndefined();
    expect(touchControlsModeFromQuery('?touch=maybe')).toBeUndefined();
  });
});
