import { FACING_VECTORS, type Facing } from '../utils/facing';
import { closestPointOnRect, type Rect } from '../utils/geometry';

export interface TargetCandidate {
  readonly id: string;
  /** Interaction footprint in world pixels (usually the object's base). */
  readonly area: Rect;
  /** Allowed player facings; any when omitted. */
  readonly from?: readonly Facing[];
}

/** Where the player is (the center of their feet) and which way they face. */
export interface Probe {
  readonly x: number;
  readonly y: number;
  readonly facing: Facing;
}

export interface TargetingOptions {
  /** Largest gap (px) between the player's feet and an object that still allows interacting. */
  readonly reach: number;
  /** Objects within this distance (px) show a faint "something here" indicator. */
  readonly awareness: number;
  /** Widest angle (degrees) between the facing direction and the object that counts as facing it. */
  readonly maxAngle: number;
}

export const DEFAULT_TARGETING: TargetingOptions = { reach: 12, awareness: 28, maxAngle: 60 };

export interface TargetingResult {
  /** What pressing interact would use right now, if anything. */
  readonly target: string | null;
  /** Everything within awareness distance (the target included). */
  readonly nearby: readonly string[];
}

/** How many pixels of distance one unit of misalignment is worth when ranking targets. */
const ALIGNMENT_WEIGHT = 16;

/**
 * Picks the object the player is facing and close enough to use, Pokémon-style: you
 * interact with what is in front of you, not merely nearby. When several qualify, the
 * closest and most squarely faced wins.
 */
export function findInteractionTarget(
  probe: Probe,
  candidates: readonly TargetCandidate[],
  options: TargetingOptions = DEFAULT_TARGETING,
): TargetingResult {
  const facing = FACING_VECTORS[probe.facing];
  const minAlignment = Math.cos((options.maxAngle * Math.PI) / 180);
  const nearby: string[] = [];
  let target: string | null = null;
  let bestScore = Infinity;

  for (const candidate of candidates) {
    const closest = closestPointOnRect(probe, candidate.area);
    const dx = closest.x - probe.x;
    const dy = closest.y - probe.y;
    const distance = Math.hypot(dx, dy);
    if (distance > options.awareness) continue;
    nearby.push(candidate.id);

    if (distance > options.reach) continue;
    if (candidate.from && !candidate.from.includes(probe.facing)) continue;

    // Standing inside an area (e.g. a flower bed) works whichever way you face.
    const alignment = distance === 0 ? 1 : (dx * facing.x + dy * facing.y) / distance;
    if (alignment < minAlignment) continue;

    const score = distance + (1 - alignment) * ALIGNMENT_WEIGHT;
    if (score < bestScore) {
      bestScore = score;
      target = candidate.id;
    }
  }
  return { target, nearby };
}
