import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TARGETING,
  findInteractionTarget,
  type TargetCandidate,
} from '../src/game/interactions/targeting';

/** A 10×6 footprint whose bottom-center is at (100, 100). */
const sign: TargetCandidate = { id: 'sign', area: { x: 95, y: 94, width: 10, height: 6 } };
const { reach, awareness } = DEFAULT_TARGETING;

describe('findInteractionTarget', () => {
  it('targets an object the player is next to and facing', () => {
    expect(findInteractionTarget({ x: 100, y: 104, facing: 'up' }, [sign]).target).toBe('sign');
  });

  it('ignores an object behind the player, but still lists it as nearby', () => {
    const result = findInteractionTarget({ x: 100, y: 104, facing: 'down' }, [sign]);
    expect(result.target).toBeNull();
    expect(result.nearby).toEqual(['sign']);
  });

  it('needs the player to be within reach', () => {
    const justInReach = findInteractionTarget({ x: 100, y: 100 + reach, facing: 'up' }, [sign]);
    const tooFar = findInteractionTarget({ x: 100, y: 100 + reach + 1, facing: 'up' }, [sign]);
    expect(justInReach.target).toBe('sign');
    expect(tooFar.target).toBeNull();
    expect(tooFar.nearby).toEqual(['sign']);
  });

  it('lists nothing beyond awareness distance', () => {
    const result = findInteractionTarget({ x: 100, y: 100 + awareness + 1, facing: 'up' }, [sign]);
    expect(result).toEqual({ target: null, nearby: [] });
  });

  it('accepts objects diagonally ahead, but not off to the side', () => {
    // Up and to the right at 45°: within the default 60° cone when facing up or right.
    expect(findInteractionTarget({ x: 90, y: 104, facing: 'up' }, [sign]).target).toBe('sign');
    expect(findInteractionTarget({ x: 90, y: 104, facing: 'right' }, [sign]).target).toBe('sign');
    // Directly to the right while facing up: not "facing it".
    expect(findInteractionTarget({ x: 85, y: 97, facing: 'up' }, [sign]).target).toBeNull();
  });

  it('respects allowed facings', () => {
    const frontOnly = { ...sign, from: ['up'] as const };
    expect(findInteractionTarget({ x: 100, y: 104, facing: 'up' }, [frontOnly]).target).toBe(
      'sign',
    );
    expect(findInteractionTarget({ x: 110, y: 97, facing: 'left' }, [frontOnly]).target).toBeNull();
  });

  it('works facing any direction while standing inside an area', () => {
    const bed: TargetCandidate = { id: 'bed', area: { x: 0, y: 0, width: 64, height: 64 } };
    for (const facing of ['up', 'down', 'left', 'right'] as const) {
      expect(findInteractionTarget({ x: 32, y: 32, facing }, [bed]).target).toBe('bed');
    }
  });

  it('prefers the closer, more squarely faced object', () => {
    const ahead: TargetCandidate = { id: 'ahead', area: { x: 95, y: 90, width: 10, height: 6 } };
    const diagonal: TargetCandidate = {
      id: 'diagonal',
      area: { x: 106, y: 92, width: 10, height: 6 },
    };
    const result = findInteractionTarget({ x: 100, y: 102, facing: 'up' }, [diagonal, ahead]);
    expect(result.target).toBe('ahead');
    expect(result.nearby).toEqual(['diagonal', 'ahead']);
  });
});
