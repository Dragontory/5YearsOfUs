import type { MapDefinition, MapRegion } from './mapTypes';

/** The region a tile is in (the first one listed, where they overlap), if any. */
export function regionAt(map: MapDefinition, x: number, y: number): MapRegion | undefined {
  return map.regions.find(
    (region) =>
      x >= region.x && x < region.x + region.width && y >= region.y && y < region.y + region.height,
  );
}

/** How long she must stay in a new region before its name shows (ms). */
export const REGION_SETTLE_MS = 350;

/**
 * Decides when to show a region's name: when she has been in a different region for a
 * moment, so stepping back and forth over a border doesn't flash names. Outside every
 * region, nothing changes: coming back into the same one later shows nothing new.
 */
export class RegionWatcher {
  private shown: string | undefined;
  private candidate: string | undefined;
  private heldMs = 0;

  /** Feed the region she is in now; returns a name to show, or undefined. */
  update(region: string | undefined, deltaMs: number): string | undefined {
    if (region === undefined || region === this.shown) {
      this.candidate = undefined;
      this.heldMs = 0;
      return undefined;
    }
    if (region !== this.candidate) {
      this.candidate = region;
      this.heldMs = 0;
    }
    this.heldMs += deltaMs;
    if (this.heldMs < REGION_SETTLE_MS) return undefined;
    this.shown = region;
    this.candidate = undefined;
    this.heldMs = 0;
    return region;
  }
}
