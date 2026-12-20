import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import { Route, type RoutePoint } from '../utils/route';
import { blockedTiles, type ReachabilityProblem } from './collision';
import type { MapDefinition, MapPoint } from './mapTypes';

/**
 * Walking side by side: how far apart they walk and how far he lags (pixels). Walking
 * across the screen, one of them is in front of the other, so he drops back a little
 * more (`stagger`) to keep them both in view.
 */
export const SIDE_BY_SIDE = { apart: 14, lag: 3, stagger: 8 } as const;

/** Half the feet's collision box (see entities/Character.ts), for checking the way. */
const FEET = { halfWidth: 5, halfHeight: 3 } as const;

/** The middle of a tile, in world pixels: where routes pass. */
export function tileMiddle(point: MapPoint): Point {
  const tile = GAME_CONFIG.tileSize;
  return { x: (point.x + 0.5) * tile, y: (point.y + 0.5) * tile };
}

/** A map's route by name, as a smooth walk in world pixels. */
export function mapRoute(map: MapDefinition, name: string): Route | undefined {
  const tiles = map.routes[name];
  return tiles ? new Route(tiles.map(tileMiddle)) : undefined;
}

/**
 * Where the two of them are at a point of a route: she walks on its right, he on its
 * left, a step behind (a little more when they walk across the screen).
 */
export function sideBySide(point: RoutePoint): { readonly her: Point; readonly him: Point } {
  const half = SIDE_BY_SIDE.apart / 2;
  // Right of the way they face (screen y points down).
  const right = { x: -Math.sin(point.heading), y: Math.cos(point.heading) };
  const back = { x: -Math.cos(point.heading), y: -Math.sin(point.heading) };
  const lag = SIDE_BY_SIDE.lag + SIDE_BY_SIDE.stagger * Math.abs(Math.cos(point.heading));
  return {
    her: { x: point.x + right.x * half, y: point.y + right.y * half },
    him: { x: point.x - right.x * half + back.x * lag, y: point.y - right.y * half + back.y * lag },
  };
}

/**
 * Checks that both of them can walk every route side by side: neither steps into a wall,
 * water, the woods or a solid object along the way.
 */
export function findBlockedRoutes(map: MapDefinition): ReachabilityProblem[] {
  // Characters don't count: he walks the route himself.
  const blocked = blockedTiles({ ...map, characters: [] });
  const tile = GAME_CONFIG.tileSize;
  const isBlocked = (x: number, y: number): boolean =>
    blocked[Math.floor(y / tile)]?.[Math.floor(x / tile)] !== false;
  const feetBlocked = ({ x, y }: Point): boolean =>
    isBlocked(x - FEET.halfWidth, y - FEET.halfHeight) ||
    isBlocked(x + FEET.halfWidth - 0.01, y - FEET.halfHeight) ||
    isBlocked(x - FEET.halfWidth, y + FEET.halfHeight - 0.01) ||
    isBlocked(x + FEET.halfWidth - 0.01, y + FEET.halfHeight - 0.01);

  const problems: ReachabilityProblem[] = [];
  for (const name of Object.keys(map.routes)) {
    const route = mapRoute(map, name);
    if (!route) continue;
    for (const point of route.sample(4)) {
      const { her, him } = sideBySide(point);
      const who = feetBlocked(her) ? 'she' : feetBlocked(him) ? 'he' : undefined;
      if (who) {
        const at = who === 'she' ? her : him;
        problems.push({
          path: `routes.${name}`,
          message:
            `Walking "${name}" side by side, ${who} would bump into something near tile ` +
            `(${Math.floor(at.x / tile)}, ${Math.floor(at.y / tile)}). Move the route ` +
            'away from it, or give the two of them more room.',
        });
        break;
      }
    }
  }
  return problems;
}
